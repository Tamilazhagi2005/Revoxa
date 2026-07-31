import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';
import Footer from '../components/Footer';
import {
  Search,
  TrendingUp,
  DollarSign,
  Recycle,
  SlidersHorizontal,
  X,
  Sparkles,
  History,
  RefreshCw,
  Info,
} from 'lucide-react';
import logoHorizontal from '../assets/logo-horizontal.png';
import logoFull from '../assets/logo-full.png';
import { fuzzyMatch } from '../utils/searchUtils.jsx';
import { aiSemanticSearch } from '../services/geminiService.js';
import { generatePersonalizedRecommendations } from '../utils/recommendationEngine.js';

const CATEGORIES = ['All', 'Books', 'Electronics', 'Hostel Items', 'Lab Equipment', 'Others'];
const CONDITIONS = ['All', 'New', 'Good', 'Used'];
const TRENDING_SEARCHES = ['Calculator', 'Laptop', 'Books', 'Arduino', 'Lab Coat', 'Freecycle'];
const DEPARTMENTS = [
  'All Departments',
  'Artificial Intelligence and Data Science (ADS)',
  'Computer Science and Engineering (CSE)',
  'Information Technology (IT)',
  'Electronics and Communication Engineering (ECE)',
  'Electrical and Electronics Engineering (EEE)',
  'Mechanical Engineering (MECH)',
  'Civil Engineering (CIVIL)',
];

const SORT_OPTIONS = [
  { label: 'Recently Added', value: 'recent' },
  { label: 'Price Low → High', value: 'price_asc' },
  { label: 'Price High → Low', value: 'price_desc' },
];

const Home = () => {
  const { items = [], stats = {}, wishlistIds = [], recentlyViewed = [], currentUser } = useAppContext();

  // Search & Suggestions states
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearchingAI, setIsSearchingAI] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  const [isSimilarOnly, setIsSimilarOnly] = useState(false);

  // Recommendations state & caching
  const [recommendations, setRecommendations] = useState([]);
  const [isRecsLoading, setIsRecsLoading] = useState(true);

  // Recent searches stored in localStorage
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('recentSearches') || '[]');
    } catch {
      return [];
    }
  });

  // Filter states
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedCondition, setSelectedCondition] = useState('All');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [freeOnly, setFreeOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  const searchContainerRef = useRef(null);

  // Requirement 9 & 10: Automatic Recommendation Generation & Caching
  useEffect(() => {
    if (!items || items.length === 0) {
      setIsRecsLoading(false);
      return;
    }

    setIsRecsLoading(true);
    const recs = generatePersonalizedRecommendations({
      items,
      currentUser,
      wishlistIds,
      recentlyViewed,
      recentSearches,
    });

    setRecommendations(recs);
    try {
      localStorage.setItem('cachedRecommendations', JSON.stringify(recs.map((i) => i.id)));
    } catch (e) {
      console.warn('LocalStorage recs cache error:', e);
    }
    setIsRecsLoading(false);
  }, [items, wishlistIds, recentlyViewed, recentSearches, currentUser?.Email, currentUser?.Department]);

  // Debounce search input by 300ms & trigger AI semantic search
  useEffect(() => {
    const handler = setTimeout(() => {
      const q = searchInput.trim();
      setDebouncedQuery(q);

      if (q) {
        saveRecentSearch(q);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Execute AI Semantic Search when query changes
  useEffect(() => {
    if (!debouncedQuery || items.length === 0) {
      setAiSearchResults(null);
      setIsSimilarOnly(false);
      return;
    }

    let isMounted = true;
    setIsSearchingAI(true);

    aiSemanticSearch({ queryText: debouncedQuery, items })
      .then((res) => {
        if (!isMounted) return;
        if (res && res.matches && res.matches.length > 0) {
          const scoreMap = new Map();
          res.matches.forEach((m) => scoreMap.set(m.id, m.relevanceScore));
          setAiSearchResults(scoreMap);
          setIsSimilarOnly(res.isSimilarOnly || false);
        } else {
          setAiSearchResults(null);
          setIsSimilarOnly(false);
        }
      })
      .catch((err) => {
        console.warn('AI search error, falling back:', err);
        setAiSearchResults(null);
        setIsSimilarOnly(false);
      })
      .finally(() => {
        if (isMounted) setIsSearchingAI(false);
      });

    return () => {
      isMounted = false;
    };
  }, [debouncedQuery, items]);

  const saveRecentSearch = (query) => {
    if (!query) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== query.toLowerCase());
      const updated = [query, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('recentSearches', JSON.stringify(updated));
      } catch (e) {
        console.warn('LocalStorage save error:', e);
      }
      return updated;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  // Click outside listener for suggestions dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter & Relevance Ranking Logic
  const filteredAndSortedItems = items
    .filter((item) => {
      let matchesSearch = true;
      if (debouncedQuery) {
        if (aiSearchResults) {
          matchesSearch = aiSearchResults.has(item.id) || fuzzyMatch(item?.ItemName || '', debouncedQuery);
        } else {
          matchesSearch =
            fuzzyMatch(item?.ItemName || '', debouncedQuery) ||
            fuzzyMatch(item?.Description || '', debouncedQuery) ||
            fuzzyMatch(item?.Category || '', debouncedQuery) ||
            fuzzyMatch(item?.PickupLocation || '', debouncedQuery);
        }
      }

      const matchesCategory = activeCategory === 'All' || item?.Category === activeCategory;
      const matchesCondition = selectedCondition === 'All' || item?.Condition === selectedCondition;
      const itemDept = item?.DepartmentPickup || item?.SellerDepartment || '';
      const matchesDept = selectedDept === 'All Departments' || itemDept.includes(selectedDept);
      const matchesFree = !freeOnly || item?.FreecycleTag || Number(item?.Price) === 0;
      const itemPrice = Number(item?.Price) || 0;
      const matchesMinPrice = !minPrice || itemPrice >= Number(minPrice);
      const matchesMaxPrice = !maxPrice || itemPrice <= Number(maxPrice);

      return matchesSearch && matchesCategory && matchesCondition && matchesDept && matchesFree && matchesMinPrice && matchesMaxPrice;
    })
    .sort((a, b) => {
      if (debouncedQuery && aiSearchResults) {
        const scoreA = aiSearchResults.get(a.id) || 0;
        const scoreB = aiSearchResults.get(b.id) || 0;
        if (scoreA !== scoreB) return scoreB - scoreA;
      }

      if (sortBy === 'price_asc') {
        return (Number(a.Price) || 0) - (Number(b.Price) || 0);
      }
      if (sortBy === 'price_desc') {
        return (Number(b.Price) || 0) - (Number(a.Price) || 0);
      }

      const aTime = a.DatePosted?.toDate ? a.DatePosted.toDate() : new Date(a.DatePosted || 0);
      const bTime = b.DatePosted?.toDate ? b.DatePosted.toDate() : new Date(b.DatePosted || 0);
      return bTime - aTime;
    });

  // Typing Suggestions dropdown
  const suggestions = debouncedQuery
    ? items
        .filter((item) => fuzzyMatch(item?.ItemName || '', debouncedQuery))
        .slice(0, 5)
    : [];

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setActiveCategory('All');
    setSelectedCondition('All');
    setSelectedDept('All Departments');
    setFreeOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('recent');
    setShowSuggestions(false);
    setAiSearchResults(null);
  };

  const freecycleItems = items.filter((item) => item?.FreecycleTag);
  const graduatingItems = items.filter((item) => item?.LeavingCampusSoonTag);

  const hasActiveFilters =
    debouncedQuery ||
    activeCategory !== 'All' ||
    selectedCondition !== 'All' ||
    selectedDept !== 'All Departments' ||
    freeOnly ||
    minPrice ||
    maxPrice ||
    sortBy !== 'recent';

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      
      {/* Top Navbar Header */}
      <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/home" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
          <img
            src={logoHorizontal}
            alt="Revoxa Logo"
            style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
          />
        </Link>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>
          Sona College Marketplace
        </div>
      </div>

      {/* Hero Banner with Full Logo */}
      <div
        className="glass-card"
        style={{
          padding: '24px 20px',
          textAlign: 'center',
          marginBottom: '20px',
          background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(34, 197, 94, 0.12) 100%)',
          border: '1px solid rgba(22, 163, 74, 0.2)',
        }}
      >
        <img
          src={logoFull}
          alt="Revoxa Full Logo Banner"
          style={{ height: '70px', width: 'auto', objectFit: 'contain', marginBottom: '8px' }}
        />
        <div
          style={{
            fontSize: '0.8rem',
            fontWeight: '700',
            color: 'var(--primary-dark)',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          Reuse • Reduce • Reimagine
        </div>
      </div>

      {/* Stats Section */}
      <div className="glass-card" style={styles.statsContainer}>
        <div style={styles.statBox}>
          <Recycle size={20} color="var(--success)" />
          <div style={styles.statValue}>
            {stats?.ItemsReused || 0}+
          </div>
          <div style={styles.statLabel}>Items Reused</div>
        </div>

        <div style={styles.statBox}>
          <DollarSign size={20} color="var(--primary-color)" />
          <div style={styles.statValue}>
            ₹{(stats?.MoneySaved || 0).toLocaleString()}
          </div>
          <div style={styles.statLabel}>Money Saved</div>
        </div>

        <div style={styles.statBox}>
          <TrendingUp size={20} color="var(--warning)" />
          <div style={styles.statValue}>
            {stats?.WastePrevented || 0}kg
          </div>
          <div style={styles.statLabel}>Waste Prevented</div>
        </div>
      </div>

      {/* AI Smart Search Bar & Filter Button */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
        <div ref={searchContainerRef} style={{ position: 'relative', flex: 1 }}>
          <input
            type="text"
            placeholder="AI Smart Search (e.g. 'cheap calculator', 'laptop under 20000')..."
            className="input-field"
            style={{ paddingLeft: '40px', paddingRight: isSearchingAI ? '36px' : '12px' }}
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            aria-label="AI Smart Search"
          />
          <Search
            size={20}
            color="var(--primary-color)"
            style={{
              position: 'absolute',
              left: '12px',
              top: '14px',
            }}
          />

          {isSearchingAI && (
            <RefreshCw
              size={16}
              className="spin"
              style={{
                position: 'absolute',
                right: '12px',
                top: '16px',
                color: 'var(--primary-color)',
              }}
            />
          )}

          {/* Typing Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div
              className="glass-card"
              style={{
                position: 'absolute',
                top: '105%',
                left: 0,
                right: 0,
                zIndex: 100,
                backgroundColor: 'var(--surface-color)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                padding: '8px 0',
              }}
            >
              <div style={{ padding: '4px 16px', fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Suggestions
              </div>
              {suggestions.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '10px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    fontSize: '0.88rem',
                    borderBottom: '1px solid var(--border-color)',
                  }}
                  onClick={() => {
                    setSearchInput(item.ItemName);
                    setShowSuggestions(false);
                  }}
                >
                  <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>{item.ItemName}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: '600' }}>
                    {item.Category} • ₹{item.Price}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          className={hasActiveFilters ? 'btn-primary' : 'btn-secondary'}
          onClick={() => setShowFiltersPanel(!showFiltersPanel)}
          style={{
            width: 'auto',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.9rem',
          }}
          aria-label="Toggle Advanced Filters"
        >
          <SlidersHorizontal size={18} />
          <span>Filters</span>
          {hasActiveFilters && (
            <span
              style={{
                backgroundColor: '#ffffff',
                color: 'var(--primary-color)',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                fontSize: '0.72rem',
                fontWeight: '800',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              !
            </span>
          )}
        </button>
      </div>

      {/* Trending & Recent Search Chips */}
      <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {recentSearches.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
              <History size={12} /> Recent:
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                onClick={() => setSearchInput(term)}
                style={styles.searchChip}
              >
                {term}
              </button>
            ))}
            <button onClick={clearRecentSearches} style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '0.72rem', cursor: 'pointer', flexShrink: 0 }}>
              Clear
            </button>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
            <TrendingUp size={12} color="var(--primary-color)" /> Trending:
          </span>
          {TRENDING_SEARCHES.map((term) => (
            <button
              key={term}
              onClick={() => setSearchInput(term)}
              style={{
                ...styles.searchChip,
                backgroundColor: 'rgba(22, 163, 74, 0.08)',
                color: 'var(--primary-dark)',
                border: '1px solid rgba(22, 163, 74, 0.2)',
              }}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Filter Panel */}
      {showFiltersPanel && (
        <div
          className="glass-card"
          style={{
            padding: '16px',
            marginBottom: '20px',
            backgroundColor: 'var(--surface-color)',
            border: '1.5px solid var(--border-color)',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <SlidersHorizontal size={16} /> Advanced Search Filters
            </h4>
            <button
              onClick={() => setShowFiltersPanel(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label style={styles.filterLabel}>Condition</label>
              <select
                className="input-field"
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                style={{ padding: '8px' }}
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>{cond === 'All' ? 'All Conditions' : cond}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={styles.filterLabel}>Department</label>
              <select
                className="input-field"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ padding: '8px' }}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={styles.filterLabel}>Sort Order</label>
              <select
                className="input-field"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{ padding: '8px' }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '180px' }}>
              <label style={styles.filterLabel}>Price Range (₹)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="number"
                  placeholder="Min ₹"
                  className="input-field"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  style={{ padding: '8px' }}
                />
                <span style={{ color: 'var(--text-muted)' }}>-</span>
                <input
                  type="number"
                  placeholder="Max ₹"
                  className="input-field"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  style={{ padding: '8px' }}
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600', marginTop: '16px' }}>
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
              />
              Show Free Items Only
            </label>
          </div>

          {hasActiveFilters && (
            <button
              className="btn-secondary"
              onClick={handleClearFilters}
              style={{ width: '100%', padding: '8px', fontSize: '0.85rem' }}
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}

      {/* Category Filter Pills */}
      <div style={styles.categoriesContainer}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            style={{
              ...styles.categoryChip,
              backgroundColor:
                activeCategory === cat
                  ? 'var(--primary-color)'
                  : 'var(--surface-color)',
              color: activeCategory === cat ? 'white' : 'var(--text-main)',
              border:
                activeCategory === cat
                  ? 'none'
                  : '1px solid var(--border-color)',
            }}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Requirement 1, 4, 7, 11: "Recommended For You" Horizontal Carousel */}
      {!hasActiveFilters && (
        <section style={{ marginBottom: '25px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
            <Sparkles size={20} color="var(--primary-color)" />
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--primary-dark)' }}>
              Recommended For You
            </h3>
          </div>

          {isRecsLoading ? (
            /* Loading Skeletons Horizontal Strip */
            <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingBottom: '10px' }}>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  style={{
                    minWidth: '170px',
                    width: '170px',
                    height: '240px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--border-color)',
                    animation: 'skeletonPulse 1.5s ease-in-out infinite',
                  }}
                />
              ))}
            </div>
          ) : recommendations.length > 0 ? (
            <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', paddingBottom: '10px' }}>
              {recommendations.map((recItem) => (
                <div key={recItem.id} style={{ minWidth: '175px', width: '175px', flexShrink: 0 }}>
                  <ItemCard item={recItem} searchQuery={debouncedQuery} showAIRecommended={true} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Browse or wishlist products to build your personalized AI recommendations.
            </div>
          )}
        </section>
      )}

      {/* Similar Products Banner if no exact match */}
      {debouncedQuery && isSimilarOnly && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: 'rgba(234, 179, 8, 0.15)', color: '#D97706', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.88rem', fontWeight: '700' }}>
          <Info size={18} />
          <span>Showing similar products.</span>
        </div>
      )}

      {/* Listings Section */}
      {!hasActiveFilters ? (
        <>
          {freecycleItems.length > 0 && (
            <Section title="Freecycle (100% Free)" items={freecycleItems} searchQuery={debouncedQuery} />
          )}

          {graduatingItems.length > 0 && (
            <Section title="Graduating Soon Sale" items={graduatingItems} searchQuery={debouncedQuery} />
          )}

          {items.length === 0 ? (
            <EmptyState
              title="No products found."
              subtitle="Be the first student to post an item in the marketplace."
              actionButton={
                <Link to="/post-item" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', padding: '10px 20px', width: 'auto' }}>
                  Post an Item
                </Link>
              }
            />
          ) : (
            <Section title="All Marketplace Items" items={items} searchQuery={debouncedQuery} />
          )}
        </>
      ) : filteredAndSortedItems.length === 0 ? (
        <EmptyState
          title="No products found."
          subtitle={`No products match your search or filter criteria.`}
          actionButton={
            <button
              onClick={handleClearFilters}
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 20px' }}
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <Section title={`Search Results (${filteredAndSortedItems.length})`} items={filteredAndSortedItems} searchQuery={debouncedQuery} />
      )}

      {/* Footer */}
      <Footer />
      
      <style>{`
        .spin {
          animation: spinRotate 1s linear infinite;
        }
        @keyframes spinRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes skeletonPulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};

const Section = ({ title, items, searchQuery }) => {
  if (!items || items.length === 0) return null;

  return (
    <div style={{ marginBottom: '25px' }}>
      <h3 style={{ marginBottom: '15px', fontSize: '1.1rem' }}>
        {title}
      </h3>

      <div style={styles.grid}>
        {items.map((item) => (
          <ItemCard key={item.id} item={item} searchQuery={searchQuery} />
        ))}
      </div>
    </div>
  );
};

const styles = {
  statsContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '15px',
    marginBottom: '20px',
    backgroundColor: 'var(--light-green)',
    color: 'var(--primary-dark)',
    border: '1px solid rgba(22, 163, 74, 0.2)',
  },

  statBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
  },

  statValue: {
    fontSize: '1.2rem',
    fontWeight: '800',
    margin: '4px 0',
  },

  statLabel: {
    fontSize: '0.7rem',
    opacity: 0.95,
  },

  categoriesContainer: {
    display: 'flex',
    gap: '10px',
    overflowX: 'auto',
    marginBottom: '20px',
    paddingBottom: '5px',
  },

  categoryChip: {
    padding: '8px 16px',
    borderRadius: '20px',
    whiteSpace: 'nowrap',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },

  searchChip: {
    padding: '4px 10px',
    borderRadius: '9999px',
    backgroundColor: 'var(--border-color)',
    color: 'var(--text-main)',
    border: 'none',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },

  filterLabel: {
    fontSize: '0.82rem',
    fontWeight: '600',
    color: 'var(--text-main)',
    marginBottom: '4px',
    display: 'block',
  },

  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '15px',
  },
};

export default Home;