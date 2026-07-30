import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { db } from '../firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { CheckCircle, Tag, Trash2, Check, PlusSquare } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';

const MyListings = () => {
  const { currentUser } = useAppContext();
  const navigate = useNavigate();
  const [activeListings, setActiveListings] = useState([]);
  const [soldListings, setSoldListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser?.Email) return;

    // Query all items for the seller without status filtering in Firestore
    const q = query(
      collection(db, 'Items'),
      where('SellerEmail', '==', currentUser.Email)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const allItems = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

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
            const aTime = a.SoldAt?.toDate ? a.SoldAt.toDate() : (a.soldAt?.toDate ? a.soldAt.toDate() : new Date(a.SoldAt || a.soldAt || 0));
            const bTime = b.SoldAt?.toDate ? b.SoldAt.toDate() : (b.soldAt?.toDate ? b.soldAt.toDate() : new Date(b.SoldAt || b.soldAt || 0));
            return bTime - aTime;
          });

        setActiveListings(active);
        setSoldListings(sold);
        setLoading(false);
      },
      (error) => {
        console.error('MyListings realtime listener error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser?.Email]);

  const handleMarkAsSold = async (itemId) => {
    const confirmed = window.confirm('Mark this listing as sold? It will be removed from the public marketplace.');
    if (!confirmed) return;

    try {
      await updateDoc(doc(db, 'Items', itemId), {
        Status: 'Sold',
        status: 'sold',
        Sold: true,
        sold: true,
        SoldAt: serverTimestamp(),
        soldAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Mark as Sold error:', err);
      alert('Failed to mark item as sold: ' + (err.message || err));
    }
  };

  const handleDeleteListing = async (itemId) => {
    const confirmed = window.confirm('Delete this listing permanently? This cannot be undone.');
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, 'Items', itemId));
    } catch (err) {
      console.error('Delete item error:', err);
      alert('Failed to delete listing: ' + (err.message || err));
    }
  };

  if (!currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ flexDirection: 'column', gap: '15px', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Please login to view your listings.</p>
        <button onClick={() => navigate('/login')} className="btn-primary" style={{ width: '200px' }}>
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <div className="flex-row-between" style={{ marginBottom: '20px' }}>
        <h2 style={{ color: 'var(--primary-dark)', margin: 0 }}>My Listings</h2>
        <button
          onClick={() => navigate('/post-item')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--primary-color)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 'bold',
            fontSize: '0.95rem',
          }}
        >
          <PlusSquare size={20} /> Post Item
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '40px 0' }}>
          <LoadingScreen message="Loading your listings..." />
        </div>
      ) : (
        <>
          {/* Active Listings Section */}
          <section style={{ marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Tag size={20} color="var(--primary-color)" />
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                Active Listings ({activeListings.length})
              </h3>
            </div>

            {activeListings.length === 0 ? (
              <EmptyState
                title="No products posted"
                subtitle="You currently have no active products listed in the marketplace."
                actionButton={
                  <button
                    onClick={() => navigate('/post-item')}
                    className="btn-primary"
                    style={{ width: 'auto', padding: '10px 20px' }}
                  >
                    Post Your First Item
                  </button>
                }
              />
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {activeListings.map((item) => (
                  <div
                    key={item.id}
                    className="glass-card"
                    style={{ padding: '16px', display: 'flex', gap: '14px', alignItems: 'center' }}
                  >
                    <img
                      src={item.Image || 'https://via.placeholder.com/80'}
                      alt={item.ItemName}
                      style={{
                        width: '70px',
                        height: '70px',
                        borderRadius: 'var(--radius-sm)',
                        objectFit: 'cover',
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span
                          style={{
                            backgroundColor: 'rgba(56, 161, 105, 0.15)',
                            color: 'var(--success)',
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            textTransform: 'uppercase',
                          }}
                        >
                          Active
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {item.Category}
                        </span>
                      </div>

                      <h4
                        style={{
                          margin: 0,
                          fontSize: '1rem',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.ItemName}
                      </h4>

                      <div style={{ fontWeight: '700', color: 'var(--primary-color)', fontSize: '0.95rem', marginTop: '2px' }}>
                        {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => handleMarkAsSold(item.id)}
                        className="btn-primary"
                        style={{
                          fontSize: '0.82rem',
                          padding: '6px 12px',
                          width: 'auto',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Check size={14} /> Mark as Sold
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--error)',
                          fontSize: '0.82rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Sold Listings Section */}
          <section>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <CheckCircle size={20} color="var(--text-muted)" />
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                Sold Listings ({soldListings.length})
              </h3>
            </div>

            {soldListings.length === 0 ? (
              <div
                className="glass-card"
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '0.9rem',
                }}
              >
                No sold items recorded yet.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {soldListings.map((item) => (
                  <div
                    key={item.id}
                    className="glass-card"
                    style={{
                      padding: '16px',
                      display: 'flex',
                      gap: '14px',
                      alignItems: 'center',
                      opacity: 0.85,
                      backgroundColor: 'rgba(0, 0, 0, 0.02)',
                    }}
                  >
                    <img
                      src={item.Image || 'https://via.placeholder.com/80'}
                      alt={item.ItemName}
                      style={{
                        width: '70px',
                        height: '70px',
                        borderRadius: 'var(--radius-sm)',
                        objectFit: 'cover',
                        filter: 'grayscale(30%)',
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span
                          style={{
                            backgroundColor: '#e53e3e',
                            color: 'white',
                            padding: '3px 10px',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.75rem',
                            fontWeight: '800',
                            letterSpacing: '0.5px',
                            textTransform: 'uppercase',
                            boxShadow: '0 2px 4px rgba(229, 62, 62, 0.3)',
                          }}
                        >
                          SOLD
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {item.Category}
                        </span>
                      </div>

                      <h4
                        style={{
                          margin: 0,
                          fontSize: '1rem',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          textDecoration: 'line-through',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {item.ItemName}
                      </h4>

                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Sold Price: {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--error)',
                          fontSize: '0.82rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default MyListings;
