import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, Star, Calendar, ShoppingBag, CheckCircle, ChevronRight } from 'lucide-react';

const formatMemberDate = (timestamp) => {
  if (!timestamp) return 'Member';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (isNaN(date.getTime())) return 'Member';
  return `Joined ${date.toLocaleDateString([], { month: 'short', year: 'numeric' })}`;
};

const SellerProfileCard = ({ seller, clickable = true, showContact = false, onContact = null }) => {
  const navigate = useNavigate();

  if (!seller) return null;

  const sellerEmail = seller.SellerEmail || seller.Email || '';
  const name = seller.SellerName || seller.Name || 'Campus Seller';
  const dept = seller.SellerDepartment || seller.Department || 'Sonatech College';
  const avatar = seller.PhotoURL || seller.photoURL || null;
  const initial = name.charAt(0).toUpperCase();

  const isVerified = seller.VerifiedBadge === true || seller.VerifiedCollegeEmail === true;
  const rating = Number(seller.SellerRating || seller.rating || 5.0).toFixed(1);
  const reviewsCount = seller.TotalReviews || seller.totalReviews || 0;
  const totalListings = seller.TotalListings || seller.activeListingsCount || 0;
  const itemsSold = seller.ItemsSold || seller.itemsSoldCount || 0;
  const memberSince = formatMemberDate(seller.CreatedAt || seller.createdAt);

  const handleCardClick = () => {
    if (clickable && sellerEmail) {
      navigate(`/seller/${encodeURIComponent(sellerEmail)}`);
    }
  };

  return (
    <div
      className="glass-card"
      onClick={handleCardClick}
      style={{
        padding: '18px',
        borderRadius: 'var(--radius-md)',
        cursor: clickable ? 'pointer' : 'default',
        transition: 'transform 0.2s, box-shadow 0.2s',
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* Profile Photo / Avatar */}
        {avatar ? (
          <img
            src={avatar}
            alt={name}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--primary-color)',
            }}
          />
        ) : (
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-color)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
              fontWeight: 'bold',
              boxShadow: 'var(--shadow-sm)',
              flexShrink: 0,
            }}
          >
            {initial}
          </div>
        )}

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <h4
              style={{
                margin: 0,
                fontSize: '1.05rem',
                fontWeight: '700',
                color: 'var(--text-main)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {name}
            </h4>
            {isVerified && <BadgeCheck size={18} color="var(--primary-color)" title="Verified College Student" />}
          </div>

          <p style={{ margin: '2px 0 6px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {dept}
          </p>

          {/* Rating & Reviews */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#EAB308', fontWeight: '800' }}>
              <Star size={14} fill="#EAB308" color="#EAB308" /> {rating}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>({reviewsCount} reviews)</span>
          </div>
        </div>

        {clickable && (
          <ChevronRight size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        )}
      </div>

      {/* Stats Summary Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-color)',
          textAlign: 'center',
          fontSize: '0.78rem',
        }}
      >
        <div>
          <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.92rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <ShoppingBag size={13} color="var(--primary-color)" /> {totalListings}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Listings</span>
        </div>

        <div>
          <div style={{ fontWeight: '700', color: 'var(--success)', fontSize: '0.92rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <CheckCircle size={13} color="var(--success)" /> {itemsSold}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Sold</span>
        </div>

        <div>
          <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
            <Calendar size={13} color="var(--text-muted)" /> {memberSince}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Joined</span>
        </div>
      </div>
    </div>
  );
};

export default SellerProfileCard;
