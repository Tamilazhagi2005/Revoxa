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
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { CheckCircle, Tag, Trash2, Check, PlusSquare, Bookmark, X, UserCheck, BarChart2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';
import { createReceiptForSale } from '../services/receiptService';
import DigitalReceiptModal from '../components/DigitalReceiptModal';

const MyListings = () => {
  const { currentUser } = useAppContext();
  const navigate = useNavigate();
  const [activeListings, setActiveListings] = useState([]);
  const [soldListings, setSoldListings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sold Buyer Selection & Receipt Modal State
  const [selectedItemForSold, setSelectedItemForSold] = useState(null);
  const [newlyGeneratedReceipt, setNewlyGeneratedReceipt] = useState(null);
  const [itemChats, setItemChats] = useState([]);
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [customBuyerEmail, setCustomBuyerEmail] = useState('');
  const [isSubmittingSold, setIsSubmittingSold] = useState(false);

  useEffect(() => {
    if (!currentUser?.Email) return;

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

  // Open modal to select buyer before marking as sold
  const handleOpenSoldModal = async (item) => {
    setSelectedItemForSold(item);
    setSelectedBuyer(null);
    setCustomBuyerEmail('');

    try {
      const q = query(collection(db, 'Chats'), where('ItemID', '==', item.id));
      const snap = await getDocs(q);
      const buyers = snap.docs.map((d) => {
        const data = d.data();
        return {
          email: data.BuyerEmail,
          name: data.BuyerName || data.BuyerEmail,
        };
      });

      // Deduplicate buyers by email
      const uniqueBuyers = Array.from(new Map(buyers.map((b) => [b.email, b])).values());
      setItemChats(uniqueBuyers);

      if (uniqueBuyers.length > 0) {
        setSelectedBuyer(uniqueBuyers[0]);
      }
    } catch (err) {
      console.warn('Fetch item chats error:', err);
    }
  };

  const handleConfirmMarkAsSold = async () => {
    if (!selectedItemForSold) return;

    const buyerEmail = selectedBuyer?.email || customBuyerEmail.trim();
    const buyerName = selectedBuyer?.name || customBuyerEmail.trim() || 'Verified Buyer';

    if (!buyerEmail) {
      alert('Please select or enter the buyer email to complete transaction marking.');
      return;
    }

    setIsSubmittingSold(true);
    try {
      // Find buyer UID from Users collection if possible
      let buyerUID = '';
      const uSnap = await getDocs(query(collection(db, 'Users'), where('Email', '==', buyerEmail)));
      if (!uSnap.empty) {
        buyerUID = uSnap.docs[0].id;
      }

      await updateDoc(doc(db, 'Items', selectedItemForSold.id), {
        Status: 'Sold',
        status: 'sold',
        Sold: true,
        sold: true,
        BuyerEmail: buyerEmail,
        BuyerName: buyerName,
        BuyerUID: buyerUID,
        SoldAt: serverTimestamp(),
        soldAt: serverTimestamp(),
      });

      // Requirement 1: Automatically generate digital receipt when marked Sold
      const createdReceipt = await createReceiptForSale({
        item: selectedItemForSold,
        buyer: { uid: buyerUID, Email: buyerEmail, Name: buyerName },
        seller: { uid: currentUser?.uid, Email: currentUser?.Email, Name: currentUser?.Name },
      });

      if (createdReceipt) {
        setNewlyGeneratedReceipt(createdReceipt);
      }

      setSelectedItemForSold(null);
    } catch (err) {
      console.error('Mark as Sold error:', err);
      alert('Failed to mark item as sold: ' + (err.message || err));
    } finally {
      setIsSubmittingSold(false);
    }
  };

  const handleToggleReserved = async (item) => {
    const currentStatus = (item.Status || item.status || '').toLowerCase();
    const nextStatus = currentStatus === 'reserved' ? 'Active' : 'Reserved';

    try {
      await updateDoc(doc(db, 'Items', item.id), {
        Status: nextStatus,
        status: nextStatus.toLowerCase(),
      });
    } catch (err) {
      console.error('Toggle Reserved error:', err);
      alert('Failed to update status: ' + (err.message || err));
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
      <div className="flex-row-between" style={{ marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <h2 style={{ color: 'var(--primary-dark)', margin: 0 }}>My Listings</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => navigate('/analytics')}
            className="btn-secondary"
            style={{
              padding: '6px 12px',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              width: 'auto',
            }}
          >
            <BarChart2 size={18} color="var(--primary-color)" /> Analytics
          </button>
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
      </div>

      {loading ? (
        <div style={{ padding: '40px 0' }}>
          <LoadingScreen message="Loading your listings..." />
        </div>
      ) : (
        <>
          {/* Active / Reserved Listings Section */}
          <section style={{ marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Tag size={20} color="var(--primary-color)" />
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                Active & Reserved Listings ({activeListings.length})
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
                {activeListings.map((item) => {
                  const isReserved = (item.Status || item.status || '').toLowerCase() === 'reserved';

                  return (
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
                              backgroundColor: isReserved ? 'rgba(245, 158, 11, 0.2)' : 'rgba(56, 161, 105, 0.15)',
                              color: isReserved ? '#D97706' : 'var(--success)',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-full)',
                              fontSize: '0.72rem',
                              fontWeight: '700',
                              textTransform: 'uppercase',
                            }}
                          >
                            {isReserved ? 'Reserved' : 'Active'}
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

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenSoldModal(item)}
                          className="btn-primary"
                          style={{
                            fontSize: '0.8rem',
                            padding: '6px 12px',
                            width: 'auto',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Check size={14} /> Mark Sold
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleReserved(item)}
                          className="btn-secondary"
                          style={{
                            fontSize: '0.8rem',
                            padding: '5px 10px',
                            width: 'auto',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Bookmark size={14} /> {isReserved ? 'Unreserve' : 'Reserve'}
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
                            marginTop: '2px',
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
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
                        Buyer: <strong>{item.BuyerName || item.BuyerEmail || 'Verified Student'}</strong>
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

          {/* Select Buyer Modal when marking as Sold */}
          {selectedItemForSold && (
            <div style={styles.modalOverlay}>
              <div className="glass-card" style={styles.modalContent}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <UserCheck size={20} color="var(--primary-color)" /> Select Buyer
                  </h3>
                  <button onClick={() => setSelectedItemForSold(null)} style={styles.closeBtn}><X size={20} /></button>
                </div>

                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                  Select the student who purchased <strong>"{selectedItemForSold.ItemName}"</strong> to enable verified review access for them.
                </p>

                {itemChats.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: '600' }}>Interested Buyers from Chats:</label>
                    {itemChats.map((b) => (
                      <label
                        key={b.email}
                        style={{
                          padding: '10px 14px',
                          border: selectedBuyer?.email === b.email ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          cursor: 'pointer',
                          backgroundColor: selectedBuyer?.email === b.email ? 'var(--light-green)' : 'var(--surface-color)',
                        }}
                      >
                        <input
                          type="radio"
                          name="buyerRadio"
                          checked={selectedBuyer?.email === b.email}
                          onChange={() => {
                            setSelectedBuyer(b);
                            setCustomBuyerEmail('');
                          }}
                        />
                        <div>
                          <strong style={{ fontSize: '0.9rem', display: 'block' }}>{b.name}</strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.email}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : null}

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
                    Or enter buyer's college email:
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. buyer@sonatech.ac.in"
                    className="input-field"
                    value={customBuyerEmail}
                    onChange={(e) => {
                      setCustomBuyerEmail(e.target.value);
                      setSelectedBuyer(null);
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleConfirmMarkAsSold}
                    className="btn-primary"
                    disabled={isSubmittingSold}
                    style={{ flex: 1 }}
                  >
                    {isSubmittingSold ? 'Marking...' : 'Confirm Sold'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedItemForSold(null)}
                    className="btn-secondary"
                    style={{ flex: 1 }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Newly Generated Digital Receipt Modal */}
          {newlyGeneratedReceipt && (
            <DigitalReceiptModal
              receipt={newlyGeneratedReceipt}
              onClose={() => setNewlyGeneratedReceipt(null)}
            />
          )}
        </>
      )}
    </div>
  );
};

const styles = {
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
};

export default MyListings;
