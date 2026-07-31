import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, MapPin, Heart, Star, Sparkles } from 'lucide-react';
import { highlightText } from '../utils/searchUtils.jsx';
import { useAppContext } from '../context/AppContext';

const ItemCard = ({ item, searchQuery = '', showAIRecommended = false }) => {
  const navigate = useNavigate();
  const { wishlistIds = [], toggleWishlist, addToRecentlyViewed } = useAppContext();

  const itemId = item?.id;
  const isFavorite = wishlistIds.includes(itemId);
  const isReserved = (item?.Status || item?.status || '').toLowerCase() === 'reserved';

  const handleCardClick = () => {
    if (addToRecentlyViewed && item) {
      addToRecentlyViewed(item);
    }
    navigate(`/item/${item.id}`);
  };

  const handleHeartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (toggleWishlist && item) {
      toggleWishlist(item);
    }
  };

  const handleSellerClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (item?.SellerEmail) {
      navigate(`/seller/${encodeURIComponent(item.SellerEmail)}`);
    }
  };

  return (
    <div
      className="glass-card"
      style={styles.card}
      onClick={handleCardClick}
    >
      <div style={styles.imageContainer}>
        <img src={item.Image || 'https://via.placeholder.com/150'} alt={item.ItemName} style={styles.image} />
        
        {/* Heart Wishlist Button */}
        <button
          type="button"
          onClick={handleHeartClick}
          aria-label={isFavorite ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(4px)',
            border: 'none',
            borderRadius: '50%',
            width: '34px',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            zIndex: 20,
            transition: 'transform 0.15s ease',
          }}
        >
          <Heart
            size={20}
            color={isFavorite ? '#EF4444' : '#4B5563'}
            fill={isFavorite ? '#EF4444' : 'none'}
          />
        </button>

        {/* AI Recommended Badge */}
        {showAIRecommended && (
          <div style={styles.aiBadge}>
            <Sparkles size={11} /> AI Recommended
          </div>
        )}

        {isReserved && (
          <div style={styles.reservedBadge}>RESERVED</div>
        )}
        {item.FreecycleTag && !isReserved && !showAIRecommended && (
          <div style={styles.freeBadge}>FREE</div>
        )}
        {item.LeavingCampusSoonTag && !showAIRecommended && (
          <div style={styles.leavingBadge}>Graduating Soon</div>
        )}
      </div>

      <div style={styles.content}>
        <div className="flex-row-between">
          <span style={styles.category}>{highlightText(item.Category, searchQuery)}</span>
          <span style={styles.condition}>{item.Condition}</span>
        </div>

        <h3 style={styles.title}>{highlightText(item.ItemName, searchQuery)}</h3>

        <div style={styles.priceRow}>
          <span style={styles.price}>
            {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
          </span>

          {Boolean(item.SavedCount) && (
            <span style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <Heart size={11} fill="#EF4444" /> {item.SavedCount}
            </span>
          )}
        </div>

        <div style={styles.locationRow}>
          <MapPin size={14} color="var(--text-muted)" />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {item.PickupLocation} {item.DepartmentPickup ? `(${item.DepartmentPickup})` : ''}
          </span>
        </div>

        <div style={styles.sellerInfo} onClick={handleSellerClick} title="View Seller Profile">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={styles.sellerName}>{item.SellerName} ({item.SellerDepartment})</span>
              {item.VerifiedBadge && <BadgeCheck size={14} color="var(--primary-color)" />}
            </div>
            
            {Boolean(item.SellerRating) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '0.75rem', fontWeight: '700', color: '#EAB308' }}>
                <Star size={12} fill="#EAB308" color="#EAB308" />
                <span>{Number(item.SellerRating).toFixed(1)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  card: {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    cursor: 'pointer',
    transition: 'transform 0.2s',
    backgroundColor: 'var(--surface-color)',
    height: '100%',
    position: 'relative',
  },
  imageContainer: {
    position: 'relative',
    height: '140px',
    width: '100%',
    backgroundColor: '#eee',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  aiBadge: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    backgroundColor: 'var(--primary-color)',
    color: 'white',
    padding: '3px 8px',
    borderRadius: 'var(--radius-full)',
    fontSize: '0.68rem',
    fontWeight: '800',
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
  },
  freeBadge: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    backgroundColor: 'var(--success)',
    color: 'white',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.7rem',
    fontWeight: 'bold',
  },
  reservedBadge: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    backgroundColor: '#F59E0B',
    color: 'white',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.7rem',
    fontWeight: 'bold',
  },
  leavingBadge: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    backgroundColor: 'var(--warning)',
    color: 'white',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '0.7rem',
    fontWeight: 'bold',
  },
  content: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
  },
  category: {
    fontSize: '0.7rem',
    color: 'var(--primary-color)',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  condition: {
    fontSize: '0.7rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'var(--border-color)',
    padding: '2px 6px',
    borderRadius: 'var(--radius-sm)',
    fontWeight: '500',
  },
  title: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: 'var(--text-main)',
    margin: '4px 0',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    lineHeight: '1.3',
  },
  priceRow: {
    marginTop: 'auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--text-main)',
  },
  locationRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    marginTop: '4px',
  },
  sellerInfo: {
    marginTop: '8px',
    paddingTop: '8px',
    borderTop: '1px solid var(--border-color)',
    cursor: 'pointer',
  },
  sellerName: {
    fontSize: '0.75rem',
    color: 'var(--primary-dark)',
    fontWeight: '600',
    textDecoration: 'underline',
  },
};

export default ItemCard;
