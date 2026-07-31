import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import {
  BadgeCheck,
  MapPin,
  MessageSquare,
  ArrowLeft,
  Share2,
  Heart,
  Flag,
  Star,
  Copy,
  Check,
  Send,
  X,
  Eye,
} from 'lucide-react';

import ItemCard from '../components/ItemCard';
import Toast from '../components/Toast';
import CampusMeetupMapCard from '../components/CampusMeetupMapCard';

import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase';
import { moderateUserContent } from '../services/moderationService';
import ContentModerationModal from '../components/ContentModerationModal';

const REPORT_REASONS = [
  'Scam',
  'Fake Listing',
  'Abuse',
  'Spam',
  'Inappropriate Behaviour',
];

const ItemDetails = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const {
    items = [],
    currentUser,
    wishlistIds = [],
    toggleWishlist,
    recentlyViewed = [],
    addToRecentlyViewed,
  } = useAppContext();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUnavailable, setIsUnavailable] = useState(false);

  // Modals & Interactivity
  const [showShareModal, setShowShareModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [sellerReviews, setSellerReviews] = useState([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState({ type: '', message: '' });

  // Moderation state
  const [isModeratingReview, setIsModeratingReview] = useState(false);
  const [moderationResult, setModerationResult] = useState(null);

  useEffect(() => {
    // 1. Check active items context
    const foundInContext = items.find((i) => i.id === itemId);
    if (foundInContext) {
      const st = (foundInContext.Status || foundInContext.status || '').toLowerCase();
      const isSold = foundInContext.Sold === true || foundInContext.sold === true || st === 'sold';
      if (isSold) {
        setIsUnavailable(true);
        setItem(null);
      } else {
        setItem(foundInContext);
        setIsUnavailable(false);
        addToRecentlyViewed(foundInContext);
      }
      setLoading(false);
      return;
    }

    // 2. Fetch directly from Firestore
    const fetchDoc = async () => {
      try {
        const docRef = doc(db, 'Items', itemId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          const st = (data.Status || data.status || '').toLowerCase();
          const isSold = data.Sold === true || data.sold === true || st === 'sold';

          if (isSold) {
            setIsUnavailable(true);
            setItem(null);
          } else {
            setItem(data);
            setIsUnavailable(false);
            addToRecentlyViewed(data);
          }
        } else {
          setIsUnavailable(true);
          setItem(null);
        }
      } catch (err) {
        console.error('Fetch item error:', err);
        setIsUnavailable(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDoc();
  }, [itemId, items]);

  // Fetch Seller Reviews
  useEffect(() => {
    if (!item?.SellerEmail) return;

    const fetchReviews = async () => {
      try {
        const q = query(
          collection(db, 'Reviews'),
          where('SellerEmail', '==', item.SellerEmail)
        );
        const snap = await getDocs(q);
        const revs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setSellerReviews(revs);
      } catch (err) {
        console.warn('Fetch seller reviews error:', err);
      }
    };

    fetchReviews();
  }, [item?.SellerEmail]);

  if (loading) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading item details...</p>
      </div>
    );
  }

  if (isUnavailable || !item) {
    return (
      <div
        className="page-container flex-row-center"
        style={{ minHeight: '60vh', flexDirection: 'column', gap: '15px', textAlign: 'center' }}
      >
        <h2 style={{ color: 'var(--text-muted)', fontSize: '1.4rem' }}>
          This item is no longer available.
        </h2>
        <button
          onClick={() => navigate('/home')}
          className="btn-primary"
          style={{ width: 'auto', padding: '10px 24px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={18} /> Back to Marketplace
        </button>
      </div>
    );
  }

  const isFavorite = wishlistIds.includes(item.id);
  const itemStatus = (item.Status || item.status || 'Active').toLowerCase();
  const isReserved = itemStatus === 'reserved';

  // Feature 3: Similar Products (Same Category / Title Keyword / Price Range, limit at least 6)
  const similarProducts = items
    .filter((i) => i.id !== item.id)
    .filter((i) => {
      const sameCat = i.Category === item.Category;
      const similarPrice = Math.abs((i.Price || 0) - (item.Price || 0)) <= 500;
      return sameCat || similarPrice;
    })
    .slice(0, 6);

  const handleChat = async () => {
    if (!currentUser) {
      alert('Please login first.');
      navigate('/login');
      return;
    }

    if (currentUser.Email === item.SellerEmail) {
      alert('You cannot chat with yourself.');
      return;
    }

    if (isReserved) {
      alert('This item is currently reserved by the seller.');
      return;
    }

    try {
      const q = query(
        collection(db, 'Chats'),
        where('ItemID', '==', item.id),
        where('BuyerEmail', '==', currentUser.Email)
      );

      const existingChats = await getDocs(q);
      if (!existingChats.empty) {
        navigate(`/chat/${existingChats.docs[0].id}`);
        return;
      }

      const chatRef = await addDoc(collection(db, 'Chats'), {
        ItemID: item.id,
        ItemName: item.ItemName,
        SellerEmail: item.SellerEmail,
        SellerName: item.SellerName,
        SellerDepartment: item.SellerDepartment || '',
        BuyerEmail: currentUser.Email,
        BuyerName: currentUser.Name,
        BuyerDepartment: currentUser.Department || '',
        BuyerYear: currentUser.GraduatingYear || '',
        LastMessage: 'Hi, is this still available?',
        UpdatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'Chats', chatRef.id, 'Messages'), {
        Sender: currentUser.Email,
        SenderName: currentUser.Name,
        Text: 'Hi, is this still available?',
        Timestamp: serverTimestamp(),
      });

      navigate(`/chat/${chatRef.id}`);
    } catch (error) {
      console.error('Chat error:', error);
      alert('Failed to create chat.');
    }
  };

  // Feature 5: Share Handlers
  const currentUrl = window.location.href;
  const shareText = `Check out "${item.ItemName}" on Revoxa Campus Marketplace for ₹${item.Price}!`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    setToast({ type: 'success', message: 'Link copied to clipboard!' });
  };

  // Feature 9: Submit Report
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportReason) {
      setToast({ type: 'warning', message: 'Please select a reason for reporting.' });
      return;
    }

    try {
      await addDoc(collection(db, 'Reports'), {
        ItemID: item.id,
        ItemName: item.ItemName,
        SellerEmail: item.SellerEmail,
        ReporterEmail: currentUser?.Email || 'Anonymous',
        Reason: reportReason,
        Details: reportDetails,
        CreatedAt: serverTimestamp(),
      });

      setShowReportModal(false);
      setReportReason('');
      setReportDetails('');
      setToast({ type: 'success', message: 'Report submitted. Thank you for keeping Revoxa safe!' });
    } catch (err) {
      console.error('Report error:', err);
      setToast({ type: 'error', message: 'Failed to submit report. Please try again.' });
    }
  };

  // Feature 2: Submit Rating & Review
  const handleSubmitReview = async (e, textOverride = null) => {
    if (e) e.preventDefault();
    if (!currentUser) {
      alert('Please login to leave a review.');
      return;
    }

    const textToSubmit = textOverride || reviewText;

    // AI Toxic Content Moderation Check
    setIsModeratingReview(true);
    const modRes = await moderateUserContent({
      text: textToSubmit,
      contentType: 'review',
      userUID: currentUser.uid || currentUser.Email,
      userEmail: currentUser.Email,
    });
    setIsModeratingReview(false);

    if (modRes.status !== 'Safe') {
      setModerationResult(modRes);
      return;
    }

    await postReviewToFirestore(textToSubmit);
  };

  const postReviewToFirestore = async (finalText) => {
    setModerationResult(null);

    try {
      // Check if user already reviewed this seller for this item
      const q = query(
        collection(db, 'Reviews'),
        where('SellerEmail', '==', item.SellerEmail),
        where('BuyerEmail', '==', currentUser.Email)
      );
      const existing = await getDocs(q);

      if (!existing.empty) {
        setToast({ type: 'warning', message: 'You have already submitted a review for this seller.' });
        setShowReviewModal(false);
        return;
      }

      await addDoc(collection(db, 'Reviews'), {
        SellerEmail: item.SellerEmail,
        BuyerEmail: currentUser.Email,
        BuyerName: currentUser.Name || 'Student',
        Rating: Number(ratingVal),
        Comment: finalText,
        ItemID: item.id,
        CreatedAt: serverTimestamp(),
      });

      setShowReviewModal(false);
      setReviewText('');
      setToast({ type: 'success', message: 'Review submitted successfully!' });

      // Refresh seller reviews
      const updatedSnap = await getDocs(
        query(collection(db, 'Reviews'), where('SellerEmail', '==', item.SellerEmail))
      );
      setSellerReviews(updatedSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Review submit error:', err);
      setToast({ type: 'error', message: 'Failed to submit review.' });
    }
  };

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary"
          style={{ width: 'auto', padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => toggleWishlist(item)}
            className="btn-secondary"
            style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            aria-label="Toggle Wishlist"
          >
            <Heart size={18} color={isFavorite ? '#EF4444' : 'var(--text-main)'} fill={isFavorite ? '#EF4444' : 'none'} />
          </button>

          <button
            onClick={() => setShowShareModal(true)}
            className="btn-secondary"
            style={{ width: 'auto', padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            aria-label="Share Listing"
          >
            <Share2 size={18} />
          </button>
        </div>
      </div>

      {/* Product Image & Badges */}
      <div style={styles.imageContainer}>
        <img src={item.Image || 'https://via.placeholder.com/400'} alt={item.ItemName} style={styles.image} />
        {isReserved ? (
          <div style={styles.reservedBadge}>RESERVED</div>
        ) : item.FreecycleTag ? (
          <div style={styles.freeBadge}>FREE</div>
        ) : null}
      </div>

      {/* Main Details Card */}
      <div className="glass-card" style={styles.detailsCard}>
        <div className="flex-row-between" style={{ marginBottom: '10px' }}>
          <span style={styles.category}>{item.Category}</span>
          <span style={styles.condition}>{item.Condition}</span>
        </div>

        <h1 style={styles.title}>{item.ItemName}</h1>

        <div style={styles.priceRow}>
          <span style={styles.price}>
            {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
          </span>
          {item.FreecycleTag && <span style={styles.freeBadge}>Freecycle</span>}
        </div>

        {/* Feature 6: Real-time Saved Count */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#EF4444', fontWeight: '700', margin: '8px 0' }}>
          <Heart size={14} fill="#EF4444" />
          <span>Saved by {item.SavedCount || (isFavorite ? 1 : 0)} students</span>
        </div>

        <p style={styles.description}>{item.Description}</p>

        <div style={styles.locationRow}>
          <MapPin size={18} color="var(--primary-color)" />
          <span>
            Meeting Point: <strong>{item.PickupLocation}</strong>
            {item.DepartmentPickup ? ` (${item.DepartmentPickup})` : ''}
          </span>
        </div>
      </div>

      {/* Smart Campus Meetup Map & Navigation Card */}
      <CampusMeetupMapCard item={item} />

      {/* Feature 7 & 2: Enhanced Seller Card & Reviews */}
      <div className="glass-card" style={styles.sellerCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0 }}>Seller Details</h3>
          <button
            onClick={() => setShowReportModal(true)}
            style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Flag size={14} /> Report Seller
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
          <div style={styles.avatar}>{item.SellerName?.charAt(0)}</div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <strong style={{ fontSize: '1rem' }}>{item.SellerName}</strong>
              {item.VerifiedBadge && <BadgeCheck size={16} color="var(--primary-color)" />}
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {item.SellerDepartment}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '0.85rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '2px', color: '#EAB308', fontWeight: '800' }}>
                <Star size={14} fill="#EAB308" color="#EAB308" /> {Number(item.SellerRating || 5.0).toFixed(1)}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>({sellerReviews.length} reviews)</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn-primary"
            disabled={isReserved}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: isReserved ? 0.6 : 1,
            }}
            onClick={handleChat}
          >
            <MessageSquare size={18} />
            {isReserved ? 'Item Reserved' : 'Chat with Seller'}
          </button>

          <button
            className="btn-secondary"
            style={{ width: 'auto', padding: '10px 14px', fontSize: '0.85rem' }}
            onClick={() => setShowReviewModal(true)}
          >
            Rate Seller
          </button>
        </div>
      </div>

      {/* Feature 3: Similar Products */}
      {similarProducts.length > 0 && (
        <div style={{ marginTop: '30px' }}>
          <h3 style={{ marginBottom: '14px', fontSize: '1.1rem' }}>You may also like</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
            {similarProducts.map((simItem) => (
              <ItemCard key={simItem.id} item={simItem} />
            ))}
          </div>
        </div>
      )}

      {/* Feature 4: Recently Viewed Horizontal Scroll */}
      {recentlyViewed.length > 1 && (
        <div style={{ marginTop: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px' }}>
            <Eye size={18} color="var(--primary-color)" />
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Recently Viewed</h3>
          </div>
          <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '10px' }}>
            {recentlyViewed.filter((rv) => rv.id !== item.id).map((rvItem) => (
              <div key={rvItem.id} style={{ minWidth: '150px', width: '150px' }}>
                <ItemCard item={rvItem} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0 }}>Share Product</h3>
              <button onClick={() => setShowShareModal(false)} style={styles.closeBtn}><X size={20} /></button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button onClick={handleCopyLink} className="btn-secondary" style={styles.shareOptionBtn}>
                {copiedLink ? <Check size={18} color="#22C55E" /> : <Copy size={18} />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Share Link'}</span>
              </button>

              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + currentUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ ...styles.shareOptionBtn, textDecoration: 'none', color: '#25D366' }}
              >
                <Send size={18} /> Share via WhatsApp
              </a>

              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ ...styles.shareOptionBtn, textDecoration: 'none', color: '#229ED9' }}
              >
                <Send size={18} /> Share via Telegram
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent('Check out ' + item.ItemName + ' on Revoxa')}&body=${encodeURIComponent(shareText + '\n\n' + currentUrl)}`}
                className="btn-secondary"
                style={{ ...styles.shareOptionBtn, textDecoration: 'none' }}
              >
                <Send size={18} /> Share via Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, color: '#EF4444' }}>Report Seller / Listing</h3>
              <button onClick={() => setShowReportModal(false)} style={styles.closeBtn}><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Reason for report:</label>
              <select
                className="input-field"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              >
                <option value="">Select reason</option>
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>

              <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Additional Details (Optional):</label>
              <textarea
                className="input-field"
                rows="3"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Explain the issue in detail..."
              />

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn-danger" style={{ flex: 1 }}>Submit Report</button>
                <button type="button" className="btn-secondary" onClick={() => setShowReportModal(false)} style={{ flex: 1 }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rate Seller Modal */}
      {showReviewModal && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0 }}>Rate {item.SellerName}</h3>
              <button onClick={() => setShowReviewModal(false)} style={styles.closeBtn}><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingVal(star)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                  >
                    <Star size={32} fill={star <= ratingVal ? '#EAB308' : 'none'} color="#EAB308" />
                  </button>
                ))}
              </div>

              <textarea
                className="input-field"
                rows="3"
                placeholder="Write an optional review..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
              />

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>Submit Rating</button>
                <button type="button" className="btn-secondary" onClick={() => setShowReviewModal(false)} style={{ flex: 1 }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Moderation Safety Check Modal */}
      <ContentModerationModal
        moderationResult={moderationResult}
        onClose={() => setModerationResult(null)}
        onApplySuggestion={(suggestedText) => {
          setReviewText(suggestedText);
          setModerationResult(null);
          handleSubmitReview(null, suggestedText);
        }}
        onProceedAnyway={
          moderationResult?.status === 'Warning'
            ? () => postReviewToFirestore(reviewText)
            : null
        }
      />

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />
    </div>
  );
};

const styles = {
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: '260px',
    borderRadius: '16px',
    overflow: 'hidden',
    marginBottom: '15px',
    backgroundColor: '#eee',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  detailsCard: {
    padding: '20px',
    marginBottom: '15px',
  },
  category: {
    fontSize: '0.8rem',
    color: 'var(--primary-color)',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  condition: {
    background: 'var(--border-color)',
    color: 'var(--text-secondary)',
    padding: '4px 8px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  title: {
    fontSize: '1.4rem',
    color: 'var(--text-main)',
  },
  priceRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  price: {
    fontSize: '1.6rem',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  freeBadge: {
    background: 'var(--primary-color)',
    color: 'white',
    padding: '4px 8px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
    fontWeight: 'bold',
  },
  reservedBadge: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    backgroundColor: '#F59E0B',
    color: 'white',
    padding: '6px 12px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.85rem',
    fontWeight: '800',
  },
  description: {
    marginTop: '10px',
    color: 'var(--text-main)',
    lineHeight: '1.5',
  },
  locationRow: {
    display: 'flex',
    gap: '8px',
    marginTop: '15px',
    color: 'var(--text-secondary)',
  },
  sellerCard: {
    padding: '20px',
  },
  avatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    background: 'var(--primary-color)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.2rem',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    padding: '20px',
  },
  modalContent: {
    width: '100%',
    maxWidth: '450px',
    padding: '20px',
    backgroundColor: 'var(--surface-color)',
    borderRadius: 'var(--radius-md)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
  },
  shareOptionBtn: {
    padding: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    justifyContent: 'center',
    fontSize: '0.9rem',
    fontWeight: '600',
  },
};

export default ItemDetails;