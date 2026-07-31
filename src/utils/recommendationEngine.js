// src/utils/recommendationEngine.js
// AI-Powered Personalized Recommendation Engine for Revoxa

/**
 * Generate Personalized Product Recommendations for User
 */
export const generatePersonalizedRecommendations = ({
  items = [],
  currentUser = null,
  wishlistIds = [],
  recentlyViewed = [],
  recentSearches = [],
}) => {
  if (!items || items.length === 0) return [];

  const currentUserEmail = currentUser?.Email || '';
  const currentDept = (currentUser?.Department || '').toLowerCase();

  // 1. Exclude user's own listings and sold items
  const candidateItems = items.filter((item) => {
    const isOwn = item.SellerEmail === currentUserEmail;
    const st = (item.Status || item.status || '').toLowerCase();
    const isSold = item.Sold === true || item.sold === true || st === 'sold';
    return !isOwn && !isSold;
  });

  if (candidateItems.length === 0) return [];

  // Extract user preferences
  const wishlistItems = items.filter((i) => wishlistIds.includes(i.id));
  const wishlistCategories = wishlistItems.map((i) => i.Category).filter(Boolean);
  const viewedCategories = recentlyViewed.map((i) => i.Category).filter(Boolean);
  const searchTerms = recentSearches.map((s) => s.toLowerCase());

  // Category frequency weights
  const categoryWeights = {};
  [...wishlistCategories, ...viewedCategories].forEach((cat) => {
    categoryWeights[cat] = (categoryWeights[cat] || 0) + 1;
  });

  // Calculate average price of user's saved/viewed items
  const userPrices = [...wishlistItems, ...recentlyViewed]
    .map((i) => Number(i.Price) || 0)
    .filter((p) => p > 0);

  const avgUserPrice = userPrices.length > 0
    ? userPrices.reduce((sum, p) => sum + p, 0) / userPrices.length
    : 0;

  const isNewUser = wishlistIds.length === 0 && recentlyViewed.length === 0 && searchTerms.length === 0;

  // 2. Score candidate items
  const scoredCandidates = candidateItems.map((item) => {
    let score = 0;

    if (isNewUser) {
      // Popularity score based on SavedCount
      score += (Number(item.SavedCount) || 0) * 15;

      // New arrival boost
      const dateVal = item.DatePosted?.toDate ? item.DatePosted.toDate() : new Date(item.DatePosted || 0);
      const hoursOld = (Date.now() - dateVal.getTime()) / (1000 * 60 * 60);
      if (hoursOld < 48) score += 25;

      // Rating boost
      score += (Number(item.SellerRating) || 5.0) * 5;
      return { item, score };
    }

    // A. Category preference match
    const catWeight = categoryWeights[item.Category] || 0;
    score += catWeight * 20;

    // B. Search terms match
    const nameLower = (item.ItemName || '').toLowerCase();
    const descLower = (item.Description || '').toLowerCase();
    searchTerms.forEach((term) => {
      if (nameLower.includes(term)) score += 30;
      if (descLower.includes(term)) score += 15;
    });

    // C. Department match
    const itemDept = (item.DepartmentPickup || item.SellerDepartment || '').toLowerCase();
    if (currentDept && itemDept.includes(currentDept)) {
      score += 25;
    }

    // D. Similar price range (+/- 40% of average user price)
    if (avgUserPrice > 0 && item.Price > 0) {
      const priceDiffRatio = Math.abs(item.Price - avgUserPrice) / avgUserPrice;
      if (priceDiffRatio <= 0.4) {
        score += 20;
      }
    }

    // E. Popularity boost
    score += (Number(item.SavedCount) || 0) * 10;

    return { item, score };
  });

  // 3. Sort by score descending & return top 6-10 unique items
  const sorted = scoredCandidates
    .sort((a, b) => b.score - a.score)
    .map((sc) => sc.item);

  // Deduplicate items
  const uniqueItems = Array.from(new Map(sorted.map((i) => [i.id, i])).values());

  return uniqueItems.slice(0, 10);
};
