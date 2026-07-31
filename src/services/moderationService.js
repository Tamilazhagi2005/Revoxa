// src/services/moderationService.js
// AI Toxic Content Detection and Moderation System for Revoxa

import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

// Basic local profanity & scam fallback regex patterns
const BAD_WORDS_REGEX = /shit|fuck|bitch|asshole|bastard|idiot|stupid|useless|scam|fraud|cheat|curse|pussy|dick/i;
const CONTACT_INFO_REGEX = /(\+?\d{10,12})|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})|(insta|instagram|whatsapp|telegram|snapchat)[:\s]*@?[\w._]+/i;

/**
 * Moderate User Content using Gemini API with local fallback
 */
export const moderateUserContent = async ({
  text,
  contentType = 'general',
  userUID = '',
  userEmail = '',
}) => {
  if (!text || !text.trim()) {
    return {
      status: 'Safe',
      safetyScore: 100,
      detectedCategory: 'Safe',
      blockedWords: [],
      reason: 'Empty text',
      suggestedText: text,
    };
  }

  let modResult = null;

  if (GEMINI_API_KEY) {
    try {
      modResult = await moderateWithGeminiAPI({ text, contentType });
    } catch (err) {
      console.warn('Gemini Moderation API failed, resorting to local fallback:', err);
    }
  }

  // Fallback to local rule engine if Gemini failed or key missing
  if (!modResult) {
    modResult = fallbackLocalModeration(text);
  }

  // Requirement 10: Log moderation results in Firestore
  try {
    await addDoc(collection(db, 'ContentModeration'), {
      ContentType: contentType,
      UserUID: userUID || userEmail || 'anonymous',
      UserEmail: userEmail || '',
      DetectedCategory: modResult.detectedCategory || 'Safe',
      SafetyScore: modResult.safetyScore || 100,
      BlockedWords: modResult.blockedWords || [],
      SuggestedText: modResult.suggestedText || text,
      Status: modResult.status,
      CreatedAt: serverTimestamp(),
    });
  } catch (logErr) {
    console.warn('ContentModeration logging error:', logErr);
  }

  return modResult;
};

/**
 * Gemini AI Toxicity Moderation API Classifier
 */
const moderateWithGeminiAPI = async ({ text, contentType }) => {
  const prompt = `You are a strict AI Content Safety and Moderation classifier for a college marketplace.
Analyze this user text submitted for "${contentType}":
"${text}"

Check for:
1. Profanity, Hate Speech, Harassment, Bullying, Threats, Sexual Content, Discrimination.
2. Spam, Scam messages, Fraudulent claims.
3. Sharing personal contact information (phone numbers, email addresses, social media IDs).

Determine:
- Status: "Safe" (Score 80-100), "Warning" (Score 50-79), or "Blocked" (Score 0-49).
- SafetyScore: Integer 0 to 100.
- DetectedCategory: Primary violation category or "Safe".
- BlockedWords: Array of specific inappropriate or offensive words/phrases found in the text.
- Reason: Clear 1-sentence explanation of why it was flagged.
- SuggestedText: Polite, professional, and friendly rewrite of the text suitable for a college marketplace.

Respond ONLY with raw JSON matching:
{
  "status": "Blocked",
  "safetyScore": 42,
  "detectedCategory": "Profanity / Bullying",
  "blockedWords": ["useless", "idiot"],
  "reason": "Contains abusive and disrespectful language targeted at another user.",
  "suggestedText": "The seller responded slowly to my inquiry."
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
          const score = Number(parsed.safetyScore) || 100;
          const status = score >= 80 ? 'Safe' : score >= 50 ? 'Warning' : 'Blocked';

          return {
            status: parsed.status || status,
            safetyScore: score,
            detectedCategory: parsed.detectedCategory || (score < 80 ? 'Inappropriate Content' : 'Safe'),
            blockedWords: Array.isArray(parsed.blockedWords) ? parsed.blockedWords : [],
            reason: parsed.reason || 'Content safety check result.',
            suggestedText: parsed.suggestedText || text,
          };
        }
      }
    } catch (e) {
      console.warn(`Gemini Moderation model ${model} error:`, e);
    }
  }

  return null;
};

// Fallback Local Profanity & Contact Filter
function fallbackLocalModeration(text) {
  const words = text.split(/\s+/);
  const foundBad = words.filter((w) => BAD_WORDS_REGEX.test(w));
  const hasContactInfo = CONTACT_INFO_REGEX.test(text);

  if (foundBad.length > 0) {
    const cleanText = text.replace(BAD_WORDS_REGEX, '***');
    return {
      status: 'Blocked',
      safetyScore: 35,
      detectedCategory: 'Profanity & Inappropriate Language',
      blockedWords: foundBad,
      reason: 'Contains offensive words that violate campus guidelines.',
      suggestedText: cleanText,
    };
  }

  if (hasContactInfo) {
    return {
      status: 'Warning',
      safetyScore: 65,
      detectedCategory: 'Personal Contact Information',
      blockedWords: ['contact info'],
      reason: 'Contains personal contact info or social media IDs. Please keep communications inside Revoxa Chat for safety.',
      suggestedText: text.replace(CONTACT_INFO_REGEX, '[contact details removed for safety]'),
    };
  }

  return {
    status: 'Safe',
    safetyScore: 98,
    detectedCategory: 'Safe',
    blockedWords: [],
    reason: 'Content passed local safety check.',
    suggestedText: text,
  };
}
