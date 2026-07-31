// src/services/geminiService.js
// Reusable Google Gemini AI Service for Revoxa Marketplace

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

/**
 * Generate AI Product Title, Description, and Key Highlights
 */
export const generateAIDescription = async ({ itemName, category, condition, price, extraInfo }) => {
  if (!GEMINI_API_KEY) {
    console.warn('VITE_GEMINI_API_KEY is not configured. Returning fallback AI description.');
    return generateFallbackDescription({ itemName, category, condition, price, extraInfo });
  }

  const priceText = price ? `Price: ₹${price}` : 'Price: Flexible campus pricing';

  const prompt = `You are an expert product copywriter for a college campus marketplace called Revoxa.
Create a compelling, clear, and professional product listing description for:
- Product Name: ${itemName}
- Category: ${category || 'General'}
- Condition: ${condition || 'Good'}
- ${priceText}
${extraInfo ? `- User Notes: ${extraInfo}` : ''}

Respond ONLY with a valid raw JSON object matching this structure:
{
  "title": "Professional Product Title",
  "description": "Engaging 2-3 paragraph product description written for college students, detailing features, condition, usefulness for study or hostel life, and pickup readiness.",
  "highlights": ["Highlight 1", "Highlight 2", "Highlight 3", "Highlight 4"]
}`;

  try {
    const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];
    let lastError = null;

    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Gemini API returned status ${response.status}`);
        }

        const data = await response.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          const parsed = JSON.parse(textResponse.trim());
          return {
            title: parsed.title || `${itemName} - ${condition} Condition`,
            description: parsed.description || '',
            highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
          };
        }
      } catch (err) {
        lastError = err;
        console.warn(`Gemini model ${model} failed, attempting fallback model:`, err);
      }
    }

    throw lastError || new Error('Failed to generate description via Gemini API');
  } catch (error) {
    console.error('Gemini description generation error:', error);
    return generateFallbackDescription({ itemName, category, condition, price, extraInfo });
  }
};

/**
 * Suggest AI Price & Range & Reason
 */
export const suggestAIPrice = async ({ itemName, category, condition, brand, purchaseYear }) => {
  if (!GEMINI_API_KEY) {
    console.warn('VITE_GEMINI_API_KEY is not configured. Returning fallback AI price suggestion.');
    return generateFallbackPrice({ itemName, category, condition, brand, purchaseYear });
  }

  const prompt = `You are a campus marketplace pricing expert for Indian colleges (prices in INR ₹).
Suggest a fair resale price and price range for:
- Product Name: ${itemName}
- Category: ${category || 'General'}
- Condition: ${condition || 'Good'}
${brand ? `- Brand: ${brand}` : ''}
${purchaseYear ? `- Purchase Year: ${purchaseYear}` : ''}

Respond ONLY with a valid raw JSON object matching this structure:
{
  "recommendedPrice": 850,
  "minPrice": 750,
  "maxPrice": 950,
  "reason": "Short 1-2 sentence explanation of expected resale value based on condition, category, and campus demand."
}`;

  try {
    const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];
    let lastError = null;

    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Gemini API returned status ${response.status}`);
        }

        const data = await response.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textResponse) {
          const parsed = JSON.parse(textResponse.trim());
          const recommended = Number(parsed.recommendedPrice || parsed.price) || 500;
          const minP = Number(parsed.minPrice) || Math.round(recommended * 0.85);
          const maxP = Number(parsed.maxPrice) || Math.round(recommended * 1.15);

          return {
            recommendedPrice: recommended,
            minPrice: minP,
            maxPrice: maxP,
            reason: parsed.reason || `Fair market value for ${condition.toLowerCase()} ${itemName} in campus resale.`,
          };
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('Failed to suggest price via Gemini API');
  } catch (error) {
    console.error('Gemini price suggestion error:', error);
    return generateFallbackPrice({ itemName, category, condition, brand, purchaseYear });
  }
};

/**
 * AI Semantic Search Engine & Relevance Ranking
 */
export const aiSemanticSearch = async ({ queryText, items = [] }) => {
  if (!queryText || !queryText.trim() || items.length === 0) {
    return { matches: [], isSimilarOnly: false };
  }

  if (!GEMINI_API_KEY) {
    return fallbackSemanticSearch({ queryText, items });
  }

  const sampleItems = items.slice(0, 30).map((i) => ({
    id: i.id,
    name: i.ItemName,
    category: i.Category,
    condition: i.Condition,
    price: i.Price,
    desc: (i.Description || '').slice(0, 120),
    dept: i.DepartmentPickup || i.SellerDepartment || '',
  }));

  const prompt = `You are an AI search engine for a college campus marketplace.
Query: "${queryText}"

Evaluate natural language intent (e.g. "laptop for programming", "cheap calculator", "books for AI students", "electronics under 1000", "free items").
Rank and score items from 0 to 100 based on intent match.
Set "isSimilarOnly" to true if no direct matches exist for the query.

Respond ONLY with valid JSON matching:
{
  "matches": [
    { "id": "item_id", "relevanceScore": 95 }
  ],
  "isSimilarOnly": false
}

Items: ${JSON.stringify(sampleItems)}`;

  try {
    const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];

    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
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
              matches: Array.isArray(parsed.matches) ? parsed.matches : [],
              isSimilarOnly: Boolean(parsed.isSimilarOnly),
            };
          }
        }
      } catch (e) {
        console.warn(`Gemini semantic search model ${model} failed:`, e);
      }
    }
  } catch (err) {
    console.error('AI Semantic Search error:', err);
  }

  return fallbackSemanticSearch({ queryText, items });
};

/**
 * AI Fake Listing Detection System using Gemini API
 */
export const detectFakeListing = async ({
  itemName,
  category,
  condition,
  price,
  description,
  existingSellerListings = [],
}) => {
  // Pre-check for duplicate title
  const isDuplicate = existingSellerListings.some(
    (item) => item.ItemName?.toLowerCase().trim() === itemName?.toLowerCase().trim()
  );

  if (!GEMINI_API_KEY) {
    return fallbackDetectFakeListing({ itemName, category, condition, price, description, isDuplicate });
  }

  const prompt = `You are a strict marketplace AI safety and fraud detection classifier for a college campus app.
Analyze the following product submission for potential fake/scam/clickbait/spam characteristics:
- Product Title: "${itemName}"
- Category: "${category}"
- Condition: "${condition}"
- Price (INR ₹): ${price}
- Description: "${description}"
${isDuplicate ? '- WARNING: Seller already posted an item with an identical title.' : ''}

Detect if there are:
1. Extremely low or unrealistic prices (e.g. ₹1 for laptop or iPhone)
2. Spam, repetitive, or blank descriptions
3. Fake, misleading, or clickbait titles
4. Inappropriate or profane language
5. Missing essential details
6. Duplicate listing

Score Risk from 0 (Safe) to 100 (Severe Fraud).
Risk Levels: Low (0-29), Medium (30-69), High (70-100).

Respond ONLY with valid raw JSON matching:
{
  "riskScore": 75,
  "riskLevel": "High",
  "detectedIssues": [
    "This price is significantly lower than similar listings.",
    "This description appears incomplete."
  ],
  "problematicFields": ["price", "description"]
}`;

  try {
    const models = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];

    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (textResponse) {
            const parsed = JSON.parse(textResponse.trim());
            const score = Number(parsed.riskScore) || 0;
            const level = score >= 70 ? 'High' : score >= 30 ? 'Medium' : 'Low';

            const detectedIssues = Array.isArray(parsed.detectedIssues) ? parsed.detectedIssues : [];
            if (isDuplicate && !detectedIssues.some((i) => i.toLowerCase().includes('duplicate'))) {
              detectedIssues.push('This listing looks similar to another one you already posted.');
            }

            return {
              riskScore: score,
              riskLevel: level,
              detectedIssues,
              problematicFields: Array.isArray(parsed.problematicFields) ? parsed.problematicFields : [],
            };
          }
        }
      } catch (err) {
        console.warn(`Gemini moderation model ${model} failed:`, err);
      }
    }
  } catch (error) {
    console.error('Gemini Moderation API error:', error);
  }

  return fallbackDetectFakeListing({ itemName, category, condition, price, description, isDuplicate });
};

// Fallback rule-based fake listing detector
function fallbackDetectFakeListing({ itemName, category, condition, price, description, isDuplicate }) {
  const issues = [];
  const fields = [];
  let score = 0;

  const numPrice = Number(price) || 0;
  const descLen = (description || '').trim().length;
  const nameLen = (itemName || '').trim().length;

  // Rule 1: Unrealistic low price for Electronics/Laptops
  if (category === 'Electronics' && numPrice > 0 && numPrice < 100) {
    score += 45;
    issues.push('This price is significantly lower than similar listings.');
    fields.push('price');
  }

  // Rule 2: Short or blank description
  if (descLen < 20) {
    score += 30;
    issues.push('This description appears incomplete.');
    fields.push('description');
  }

  // Rule 3: Clickbait title
  if (nameLen < 4 || /buy now|cheap|free money|click here|cash/i.test(itemName)) {
    score += 25;
    issues.push('The title contains potential clickbait terms.');
    fields.push('itemName');
  }

  // Rule 4: Duplicate
  if (isDuplicate) {
    score += 35;
    issues.push('This listing looks similar to another one you already posted.');
    fields.push('itemName');
  }

  const riskLevel = score >= 70 ? 'High' : score >= 30 ? 'Medium' : 'Low';

  return {
    riskScore: score,
    riskLevel,
    detectedIssues: issues,
    problematicFields: fields,
  };
}

// Fallback search scorer
function fallbackSemanticSearch({ queryText, items }) {
  const normQuery = queryText.toLowerCase().trim();

  const scored = items.map((item) => {
    let score = 0;
    const name = (item.ItemName || '').toLowerCase();
    const desc = (item.Description || '').toLowerCase();
    const cat = (item.Category || '').toLowerCase();
    const dept = (item.DepartmentPickup || item.SellerDepartment || '').toLowerCase();

    if (name.includes(normQuery)) score += 50;
    if (desc.includes(normQuery)) score += 25;
    if (cat.includes(normQuery)) score += 30;
    if (dept.includes(normQuery)) score += 20;

    const priceMatch = normQuery.match(/(?:under|below|less than|max)\s*₹?\s*(\d+)/i);
    if (priceMatch) {
      const targetMax = Number(priceMatch[1]);
      if ((item.Price || 0) <= targetMax) score += 30;
    }

    if (normQuery.includes('free') && (item.FreecycleTag || item.Price === 0)) score += 50;
    if (normQuery.includes('cheap') && item.Price < 500) score += 20;

    return { id: item.id, relevanceScore: score };
  });

  const valid = scored.filter((s) => s.relevanceScore > 0);
  const isSimilarOnly = valid.length === 0;

  return {
    matches: isSimilarOnly
      ? items.slice(0, 6).map((i) => ({ id: i.id, relevanceScore: 30 }))
      : valid.sort((a, b) => b.relevanceScore - a.relevanceScore),
    isSimilarOnly,
  };
}

// Smart fallback generators
function generateFallbackDescription({ itemName, category, condition, price, extraInfo }) {
  const title = `${itemName} - ${condition} Condition`;
  const priceSnippet = price ? `Priced affordably at ₹${price}.` : 'Offered at a student-friendly price.';
  const description = `Well-maintained ${itemName} in ${condition.toLowerCase()} condition. ${priceSnippet} Ideal for engineering coursework, lab assignments, hostel use, or general student life. Inspected, fully functional, and ready for fast pickup on campus.`;
  const highlights = [
    `${condition} Condition`,
    `Category: ${category || 'General'}`,
    `Clean & Well Maintained`,
    `Available for Immediate Campus Pickup`,
  ];
  if (extraInfo) highlights.push(extraInfo);

  return { title, description, highlights };
}

function generateFallbackPrice({ itemName, category, condition }) {
  const catBase = {
    Books: 300,
    Electronics: 2200,
    'Hostel Items': 500,
    'Lab Equipment': 850,
    Others: 400,
  };
  const condMult = { New: 0.8, Good: 0.6, Used: 0.45 };

  const base = catBase[category] || 500;
  const mult = condMult[condition] || 0.55;
  const recommended = Math.round((base * mult) / 10) * 10;
  const minP = Math.round((recommended * 0.85) / 10) * 10;
  const maxP = Math.round((recommended * 1.15) / 10) * 10;

  const itemLabel = itemName ? `"${itemName}"` : `${condition.toLowerCase()} ${category.toLowerCase()} items`;

  return {
    recommendedPrice: recommended,
    minPrice: minP,
    maxPrice: maxP,
    reason: `${condition} condition ${itemLabel} generally sell between ₹${minP} and ₹${maxP} in campus marketplaces.`,
  };
}
