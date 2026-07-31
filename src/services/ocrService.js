// src/services/ocrService.js
// OCR & AI Vision Processing Service for Revoxa Product Scanning

import Tesseract from 'tesseract.js';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

/**
 * Scan image file or camera capture using OCR + Gemini AI Vision
 */
export const scanProductImageWithOCR = async (imageFile) => {
  if (!imageFile) {
    throw new Error('No image file provided for scanning.');
  }

  let extractedText = '';
  let ocrConfidence = 80;

  // Step 1: Run Tesseract.js OCR in browser
  try {
    const result = await Tesseract.recognize(imageFile, 'eng', {
      logger: (m) => console.log('OCR Progress:', m),
    });
    extractedText = result?.data?.text || '';
    ocrConfidence = Math.round(result?.data?.confidence || 75);
  } catch (err) {
    console.warn('Tesseract.js OCR failed, proceeding with Gemini Vision fallback:', err);
  }

  // Convert image to base64 for Gemini Vision API if key available
  let base64Image = null;
  try {
    base64Image = await fileToBase64(imageFile);
  } catch (e) {
    console.warn('Base64 conversion failed:', e);
  }

  // Step 2: Gemini AI Analysis of extracted text & image
  if (GEMINI_API_KEY && base64Image) {
    try {
      const aiResult = await analyzeProductVisionWithGemini({
        base64Image,
        extractedText,
      });

      if (aiResult) {
        return {
          ...aiResult,
          extractedText,
          confidence: ocrConfidence < 50 || aiResult.lowConfidence ? 'low' : 'high',
        };
      }
    } catch (err) {
      console.warn('Gemini Vision analysis failed, returning OCR fallback:', err);
    }
  }

  // Step 3: Fallback parsing if Gemini API key absent or failed
  return parseFallbackOCRData(extractedText, ocrConfidence);
};

/**
 * Analyze Product using Gemini Multimodal Vision API
 */
const analyzeProductVisionWithGemini = async ({ base64Image, extractedText }) => {
  const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, '');

  const prompt = `You are an expert product identification and OCR AI for a campus marketplace.
Analyze this product photo and extracted OCR text:
"${extractedText.slice(0, 300)}"

Identify:
1. Product Name (e.g. "Casio fx-991EX Scientific Calculator", "Engineering Physics - H.K. Malik", "Dell KB216 Wired Keyboard")
2. Category (Must be one of: Books, Electronics, Hostel Items, Lab Equipment, Others)
3. Condition (New, Good, or Used)
4. Brand (e.g. Casio, Dell, Pearson, McGraw Hill)
5. Model / Author / Edition
6. Professional marketplace description (2-3 paragraphs detailing features, specs, and condition).

Respond ONLY with valid raw JSON matching:
{
  "itemName": "Identified Product Name",
  "category": "Books",
  "condition": "Good",
  "brand": "Pearson",
  "description": "Auto-extracted description with book edition / model details...",
  "lowConfidence": false
}`;

  const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: cleanBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          const parsed = JSON.parse(textResponse.trim());
          return {
            itemName: parsed.itemName || 'Scanned Product',
            category: parsed.category || 'Others',
            condition: parsed.condition || 'Good',
            brand: parsed.brand || '',
            description: parsed.description || extractedText,
            lowConfidence: Boolean(parsed.lowConfidence),
          };
        }
      }
    } catch (err) {
      console.warn(`Gemini Vision model ${model} error:`, err);
    }
  }

  return null;
};

// Fallback rule parser for raw OCR text
function parseFallbackOCRData(text, confidence) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 3);

  const itemName = lines.length > 0 ? lines[0] : 'Scanned Campus Item';

  let category = 'Others';
  const textLower = text.toLowerCase();
  if (/book|edition|author|publisher|isbn|volume|edition|physics|chemistry|math/i.test(textLower)) {
    category = 'Books';
  } else if (/casio|calculator|fx-|scientific/i.test(textLower)) {
    category = 'Electronics';
  } else if (/keyboard|mouse|laptop|charger|usb|dell|hp|lenovo/i.test(textLower)) {
    category = 'Electronics';
  } else if (/lab|beaker|coat|multimeter|microscope/i.test(textLower)) {
    category = 'Lab Equipment';
  }

  return {
    itemName,
    category,
    condition: 'Good',
    brand: lines.length > 1 ? lines[1] : '',
    description: text ? `Extracted Product Specs:\n${text}` : 'Scanned item description.',
    extractedText: text,
    confidence: confidence < 50 || lines.length === 0 ? 'low' : 'high',
  };
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}
