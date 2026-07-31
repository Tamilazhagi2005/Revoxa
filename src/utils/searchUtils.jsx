// src/utils/searchUtils.jsx
// Smart Search, Typo Tolerance, Fuzzy Matching, and Keyword Highlighting
import React from 'react';

/**
 * Calculate Levenshtein distance between two strings
 */
export const levenshteinDistance = (a, b) => {
  const matrix = [];
  const lenA = a.length;
  const lenB = b.length;

  for (let i = 0; i <= lenA; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= lenB; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[lenA][lenB];
};

/**
 * Check if text fuzzy matches query with typo tolerance
 */
export const fuzzyMatch = (text = '', query = '') => {
  if (!query || !query.trim()) return true;
  if (!text) return false;

  const normalizedText = text.toLowerCase().trim();
  const normalizedQuery = query.toLowerCase().trim();

  // 1. Direct substring match
  if (normalizedText.includes(normalizedQuery)) return true;

  // 2. Word-by-word token matching & typo tolerance
  const queryTokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const textTokens = normalizedText.split(/\s+/).filter(Boolean);

  return queryTokens.every((qToken) => {
    // Check direct substring in any token
    if (textTokens.some((tToken) => tToken.includes(qToken))) return true;

    // Check Levenshtein distance for typos (allow max 2 edits for words > 4 chars)
    const maxDist = qToken.length > 5 ? 2 : qToken.length > 3 ? 1 : 0;
    if (maxDist > 0) {
      return textTokens.some((tToken) => {
        const dist = levenshteinDistance(qToken, tToken.slice(0, qToken.length + 1));
        return dist <= maxDist;
      });
    }

    return false;
  });
};

/**
 * Highlight matching query keywords inside text string
 */
export const highlightText = (text = '', query = '') => {
  if (!text || !query || !query.trim()) return text;

  const queryTerms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (queryTerms.length === 0) return text;

  const regex = new RegExp(`(${queryTerms.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark
        key={i}
        style={{
          backgroundColor: '#FDE047',
          color: '#1E2937',
          padding: '1px 3px',
          borderRadius: '3px',
          fontWeight: '700',
        }}
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
};
