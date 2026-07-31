import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { db } from '../firebase';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';

import {
  BadgeCheck,
  Star,
  ArrowLeft,
  MessageSquare,
  ShoppingBag,
  CheckCircle,
  Calendar,
  CheckCircle2,
  Tag,
} from 'lucide-react';

import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';

const formatMemberDate = (timestamp) => {
  if (!timestamp) return 'Member';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (isNaN(date.getTime())) return 'Member';
  return `Joined ${date.toLocaleDateString([], { month: 'short', year: 'numeric' })}`;
};

const formatReviewDate = (timestamp) => {
  if (!timestamp) return 'Recently';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

const SellerProfile = () => {
  const { sellerEmail } = useParams();
  const decodedEmail = decodeURIComponent(sellerEmail || '');
  const navigate = useNavigate();

  const { currentUser } = useAppContext();

  const [sellerData, setSellerData] = useState(null);
  const [activeItems, setActiveItems] = useState([]);
  const [soldItems, setSoldItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'sold' | 'reviews'

  useEffect(() => {
    if (!decodedEmail) return;

    const fetchSellerProfile = async () => {
      setLoading(true);
      try {
        // 1. Fetch User details from Users collection
        let userObj = null;

        // Query by Email
        const uSnap = await getDocs(
          query(collection(db, 'Users'), where('Email', '==', decodedEmail))
        );

        if (!uSnap.empty) {
          userObj = { uid: uSnap.docs[0].id, ...uSnap.docs[0].data() };
        }

        // 2. Fetch all items posted by this seller
        const itemsSnap = await getDocs(
          query(collection(db, 'Items'), where('SellerEmail', '==', decodedEmail))
        );

        const allItems = itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        const active = allItems
          .filter((item) => {
            const st = (item.Status || item.status || '').toLowerCase();
            const isSold = item.Sold === true || item.sold === true || st === 'sold';
            return !isSold;
          })
          .sort((a, b) => {
            const aTime = a.DatePosted?.toDate ? a.DatePosted.toDate() : new Date(a.DatePosted || 0);
            const bTime = b.DatePosted?.toDate ? b.DatePosted.toDate() : new Date(b.DatePosted || 0);
            return bTime - aTime;
          });

        const sold = allItems
          .filter((item) => {
            const st = (item.Status || item.status || '').toLowerCase();
            return item.Sold === true || item.sold === true || st === 'sold';
          })
          .sort((a, b) => {
            const aTime = a.SoldAt?.toDate ? a.SoldAt.toDate() : new Date(a.SoldAt || 0);
            const bTime = b.SoldAt?.toDate ? b.SoldAt.toDate() : new Date(b.SoldAt || 0);
            return bTime - aTime;
          });

        setActiveItems(active);
        setSoldItems(sold);

        // 3. Fetch all reviews for this seller
        const revSnap = await getDocs(
          query(collection(db, 'Reviews'), where('SellerEmail', '==', decodedEmail))
        );

        const revList = revSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const aT = a.CreatedAt?.toDate ? a.CreatedAt.toDate() : new Date(a.CreatedAt || 0);
            const bT = b.CreatedAt?.toDate ? b.CreatedAt.toDate() : new Date(b.CreatedAt || 0);
            return bT - aT;
          });

        setReviews(revList);

        // Fallback profile if user document doesn't exist explicitly
        if (!userObj) {
          const sampleItem = allItems[0];
          userObj = {
            Name: sampleItem?.SellerName || decodedEmail.split('@')[0],
            Email: decodedEmail,
            Department: sampleItem?.SellerDepartment || 'Sonatech College',
            VerifiedCollegeEmail: true,
            VerifiedBadge: sampleItem?.SellerVerified || false,
            SellerRating: 5.0,
            TotalReviews: 0,
            CreatedAt: new Date().toISOString(),
          };
        }

        setSellerData(userObj);
      } catch (err) {
        console.error('Fetch seller profile error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSellerProfile();
  }, [decodedEmail]);

  const handleContactSeller = async () => {
    if (!currentUser) {
      alert('Please login first.');
      navigate('/login');
      return;
    }

    if (currentUser.Email === decodedEmail) {
      alert('You cannot chat with yourself.');
      return;
    }

    if (activeItems.length === 0) {
      navigate('/chats');
      return;
    }

    // Pick first active item to initiate chat
    const targetItem = activeItems[0];

    try {
      const q = query(
        collection(db, 'Chats'),
        where('ItemID', '==', targetItem.id),
        where('BuyerEmail', '==', currentUser.Email)
      );

      const existingChats = await getDocs(q);
      if (!existingChats.empty) {
        navigate(`/chat/${existingChats.docs[0].id}`);
        return;
      }

      const chatRef = await addDoc(collection(db, 'Chats'), {
        ItemID: targetItem.id,
        ItemName: targetItem.ItemName,
        SellerEmail: targetItem.SellerEmail,
        SellerName: targetItem.SellerName,
        SellerDepartment: targetItem.SellerDepartment || '',
        BuyerEmail: currentUser.Email,
        BuyerName: currentUser.Name,
        BuyerDepartment: currentUser.Department || '',
        BuyerYear: currentUser.GraduatingYear || '',
        LastMessage: 'Hi, I saw your seller profile on Revoxa.',
        UpdatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'Chats', chatRef.id, 'Messages'), {
        Sender: currentUser.Email,
        SenderName: currentUser.Name,
        Text: 'Hi, I saw your seller profile on Revoxa.',
        Timestamp: serverTimestamp(),
      });

      navigate(`/chat/${chatRef.id}`);
    } catch (err) {
      console.error('Contact seller error:', err);
      navigate('/chats');
    }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ paddingBottom: '90px' }}>
        <LoadingScreen message="Loading seller profile..." />
      </div>
    );
  }

  if (!sellerData) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh', flexDirection: 'column', gap: '15px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Seller profile not found.</p>
        <button onClick={() => navigate('/home')} className="btn-primary" style={{ width: 'auto', padding: '10px 20px' }}>
          Back to Marketplace
        </button>
      </div>
    );
  }

  const name = sellerData.Name || decodedEmail.split('@')[0];
  const dept = sellerData.Department || 'Sonatech College';
  const isVerified = sellerData.VerifiedBadge === true || sellerData.VerifiedCollegeEmail === true;
  const avatar = sellerData.PhotoURL || sellerData.photoURL || null;

  const totalReviewsCount = reviews.length;
  const calculatedRating = totalReviewsCount > 0
    ? (reviews.reduce((sum, r) => sum + (Number(r.Rating) || 0), 0) / totalReviewsCount).toFixed(1)
    : Number(sellerData.SellerRating || 5.0).toFixed(1);

  const isSelf = currentUser?.Email === decodedEmail;

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      {/* Top Header Navigation */}
      <div style={{ marginBottom: '16px' }}>
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary"
          style={{ width: 'auto', padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      {/* Main Seller Profile Header Card */}
      <div className="glass-card" style={styles.headerCard}>
        <div style={styles.avatarLarge}>
          {avatar ? (
            <img src={avatar} alt={name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: '14px', width: '100%' }}>
          <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0, fontSize: '1.4rem' }}>
            {name}
            {isVerified && <BadgeCheck size={22} color="var(--primary-color)" title="Verified College Student" />}
          </h2>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '4px 0 10px 0' }}>
            {dept} • {decodedEmail}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <span style={styles.badge}>Verified Campus Member</span>
            <span style={{ ...styles.badge, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={13} color="var(--primary-dark)" /> {formatMemberDate(sellerData.CreatedAt || sellerData.createdAt)}
            </span>
          </div>

          {/* Key Metrics Stats Grid */}
          <div style={styles.statsRow}>
            <div style={styles.statBox} onClick={() => setActiveTab('active')}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                <ShoppingBag size={16} color="var(--primary-color)" />
                <span style={styles.statNumber}>{activeItems.length}</span>
              </div>
              <div style={styles.statLabel}>Active Listings</div>
            </div>

            <div style={styles.statBox} onClick={() => setActiveTab('sold')}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                <CheckCircle size={16} color="var(--success)" />
                <span style={styles.statNumber}>{soldItems.length}</span>
              </div>
              <div style={styles.statLabel}>Items Sold</div>
            </div>

            <div style={styles.statBox} onClick={() => setActiveTab('reviews')}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                <Star size={16} fill="#EAB308" color="#EAB308" />
                <span style={styles.statNumber}>{calculatedRating}</span>
              </div>
              <div style={styles.statLabel}>{totalReviewsCount} Reviews</div>
            </div>
          </div>

          {/* Action Button */}
          {!isSelf && (
            <button
              onClick={handleContactSeller}
              className="btn-primary"
              style={{
                marginTop: '16px',
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px',
                fontSize: '0.95rem',
              }}
            >
              <MessageSquare size={18} /> Chat with Seller
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div style={styles.tabBar}>
        <button
          style={activeTab === 'active' ? styles.activeTabBtn : styles.tabBtn}
          onClick={() => setActiveTab('active')}
        >
          <Tag size={16} /> Active ({activeItems.length})
        </button>

        <button
          style={activeTab === 'sold' ? styles.activeTabBtn : styles.tabBtn}
          onClick={() => setActiveTab('sold')}
        >
          <CheckCircle size={16} /> Sold ({soldItems.length})
        </button>

        <button
          style={activeTab === 'reviews' ? styles.activeTabBtn : styles.tabBtn}
          onClick={() => setActiveTab('reviews')}
        >
          <Star size={16} /> Reviews ({reviews.length})
        </button>
      </div>

      {/* Tab 1: Active Listings */}
      {activeTab === 'active' && (
        <section>
          {activeItems.length === 0 ? (
            <EmptyState
              title="No active listings"
              subtitle="This seller currently has no active items for sale."
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
              {activeItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Sold Listings */}
      {activeTab === 'sold' && (
        <section>
          {soldItems.length === 0 ? (
            <EmptyState
              title="No sold items"
              subtitle="This seller has not recorded any sold listings yet."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {soldItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-card"
                  style={{
                    padding: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    opacity: 0.88,
                  }}
                >
                  <img
                    src={item.Image || 'https://via.placeholder.com/80'}
                    alt={item.ItemName}
                    style={{
                      width: '65px',
                      height: '65px',
                      borderRadius: 'var(--radius-sm)',
                      objectFit: 'cover',
                      filter: 'grayscale(20%)',
                    }}
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                      <span
                        style={{
                          backgroundColor: '#EF4444',
                          color: 'white',
                          padding: '2px 7px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.68rem',
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        SOLD
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.Category}</span>
                    </div>

                    <h4
                      style={{
                        margin: 0,
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        color: 'var(--text-muted)',
                        textDecoration: 'line-through',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.ItemName}
                    </h4>

                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Price: {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Seller Reviews */}
      {activeTab === 'reviews' && (
        <section>
          {reviews.length === 0 ? (
            <EmptyState
              title="No seller reviews yet"
              subtitle="Be the first verified buyer to leave a review after purchasing an item from this seller!"
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reviews.map((rev) => (
                <div key={rev.id} className="glass-card" style={{ padding: '14px', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{rev.BuyerName}</strong>
                      {rev.VerifiedPurchase && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            backgroundColor: 'rgba(34, 197, 94, 0.15)',
                            color: '#16A34A',
                            fontSize: '0.7rem',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                          }}
                        >
                          <CheckCircle2 size={12} /> Verified Purchase
                        </span>
                      )}
                    </div>

                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {formatReviewDate(rev.CreatedAt)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginBottom: '6px' }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={14}
                        fill={s <= rev.Rating ? '#EAB308' : 'none'}
                        color="#EAB308"
                      />
                    ))}
                  </div>

                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                    {rev.Comment}
                  </p>

                  {rev.ItemName && (
                    <div style={{ marginTop: '8px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      Purchased Item: <em>"{rev.ItemName}"</em>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

const styles = {
  headerCard: {
    padding: '26px 20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    background: 'linear-gradient(180deg, rgba(47, 138, 74, 0.12) 0%, rgba(255,255,255,0.75) 100%)',
    marginBottom: '20px',
  },
  avatarLarge: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary-color)',
    color: 'white',
    fontSize: '2.2rem',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 'var(--shadow-md)',
    overflow: 'hidden',
  },
  badge: {
    backgroundColor: 'rgba(47, 138, 74, 0.1)',
    color: 'var(--primary-dark)',
    padding: '4px 10px',
    borderRadius: 'var(--radius-full)',
    fontSize: '0.78rem',
    fontWeight: '600',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px',
    marginTop: '10px',
  },
  statBox: {
    backgroundColor: 'var(--surface-color)',
    padding: '12px 8px',
    borderRadius: 'var(--radius-md)',
    textAlign: 'center',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid var(--border-color)',
    cursor: 'pointer',
  },
  statNumber: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  statLabel: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  tabBar: {
    display: 'flex',
    gap: '8px',
    marginBottom: '16px',
    backgroundColor: 'var(--surface-color)',
    padding: '4px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
  },
  tabBtn: {
    flex: 1,
    padding: '10px 4px',
    border: 'none',
    background: 'none',
    color: 'var(--text-muted)',
    fontSize: '0.82rem',
    fontWeight: '600',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
  },
  activeTabBtn: {
    flex: 1,
    padding: '10px 4px',
    border: 'none',
    backgroundColor: 'var(--primary-color)',
    color: 'white',
    fontSize: '0.82rem',
    fontWeight: '700',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    boxShadow: 'var(--shadow-sm)',
  },
};

export default SellerProfile;
