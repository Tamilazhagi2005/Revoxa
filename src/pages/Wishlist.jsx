import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import EmptyState from '../components/EmptyState';
import { Heart, Trash2, ExternalLink } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';

const Wishlist = () => {
  const { items = [], wishlistIds = [], toggleWishlist, currentUser } = useAppContext();
  const navigate = useNavigate();
  const [firestoreWishlist, setFirestoreWishlist] = useState([]);

  const uid = auth.currentUser?.uid || currentUser?.UserID || currentUser?.uid;

  useEffect(() => {
    if (!uid) return;

    const wishRef = collection(db, 'Users', uid, 'Wishlist');
    const unsubscribe = onSnapshot(
      wishRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setFirestoreWishlist(list);
      },
      (err) => console.warn('Wishlist page listener error:', err)
    );

    return () => unsubscribe();
  }, [uid]);

  if (!currentUser && !auth.currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh', flexDirection: 'column', gap: '15px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Please login to view your saved wishlist items.</p>
        <button onClick={() => navigate('/login')} className="btn-primary" style={{ width: '200px' }}>
          Login
        </button>
      </div>
    );
  }

  // Merge items from context and firestore subcollection for total accuracy
  const wishlistItems = firestoreWishlist.map((wDoc) => {
    const fullItem = items.find((i) => i.id === wDoc.id || i.id === wDoc.ItemID);
    return fullItem || {
      id: wDoc.id || wDoc.ItemID,
      ItemName: wDoc.ItemName || 'Saved Item',
      Price: wDoc.Price || 0,
      Image: wDoc.Image || 'https://via.placeholder.com/100',
      Category: wDoc.Category || 'Marketplace',
      SellerName: wDoc.SellerName || 'Seller',
      SellerDepartment: wDoc.SellerDepartment || '',
    };
  });

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <Heart size={24} color="#EF4444" fill="#EF4444" />
        <h2 style={{ margin: 0, color: 'var(--primary-dark)' }}>My Wishlist</h2>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
          ({wishlistItems.length} saved)
        </span>
      </div>

      {wishlistItems.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          subtitle="Click the heart icon on any product to save it to your wishlist for quick access later."
          actionButton={
            <button onClick={() => navigate('/home')} className="btn-primary" style={{ width: 'auto', padding: '10px 20px' }}>
              Browse Products
            </button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {wishlistItems.map((item) => (
            <div
              key={item.id}
              className="glass-card"
              style={{
                padding: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                backgroundColor: 'var(--surface-color)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {/* Product Image */}
              <img
                src={item.Image || 'https://via.placeholder.com/100'}
                alt={item.ItemName}
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: 'var(--radius-sm)',
                  objectFit: 'cover',
                  flexShrink: 0,
                  backgroundColor: '#eee',
                }}
              />

              {/* Product Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--primary-color)', fontWeight: '700', textTransform: 'uppercase' }}>
                  {item.Category}
                </span>
                <h4
                  style={{
                    margin: '2px 0 4px 0',
                    fontSize: '0.98rem',
                    color: 'var(--text-main)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.ItemName}
                </h4>
                <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary-dark)', marginBottom: '4px' }}>
                  {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Seller: <strong>{item.SellerName}</strong> ({item.SellerDepartment})
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                <button
                  onClick={() => navigate(`/item/${item.id}`)}
                  className="btn-primary"
                  style={{
                    padding: '8px 12px',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    width: 'auto',
                  }}
                >
                  <ExternalLink size={14} /> Open
                </button>

                <button
                  onClick={() => toggleWishlist(item)}
                  className="btn-danger"
                  style={{
                    padding: '8px 12px',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    width: 'auto',
                  }}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
