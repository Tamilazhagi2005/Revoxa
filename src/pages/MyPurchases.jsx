// src/pages/MyPurchases.jsx
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { fetchBuyerPurchases } from '../services/receiptService';
import DigitalReceiptModal from '../components/DigitalReceiptModal';
import { ShoppingBag, FileText, ArrowLeft, Download, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MyPurchases = () => {
  const { currentUser } = useAppContext();
  const navigate = useNavigate();

  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    const loadPurchases = async () => {
      if (!currentUser?.Email) return;
      const data = await fetchBuyerPurchases(currentUser.Email);
      setPurchases(data);
      setLoading(false);
    };
    loadPurchases();
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Please login to view your purchase history.</p>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
          <ArrowLeft size={22} color="var(--text-main)" />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingBag size={24} color="var(--primary-color)" /> My Purchases
          </h1>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Your purchase history & digital receipts</span>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading purchase history...</div>
      ) : purchases.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          <ShoppingBag size={48} color="var(--text-muted)" style={{ margin: '0 auto 12px auto', display: 'block', opacity: 0.5 }} />
          <h3 style={{ margin: 0, color: 'var(--text-main)' }}>No Purchases Yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '6px 0 16px 0' }}>
            Items you buy on Revoxa will appear here with digital receipts.
          </p>
          <button onClick={() => navigate('/home')} className="btn-primary" style={{ width: 'auto', padding: '10px 20px', display: 'inline-flex' }}>
            Explore Marketplace
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {purchases.map((item) => (
            <div
              key={item.id}
              className="glass-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '14px',
                backgroundColor: 'var(--surface-color)',
                border: '1.5px solid var(--border-color)',
              }}
            >
              {item.ItemImage && (
                <img
                  src={item.ItemImage}
                  alt={item.ItemName}
                  style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }}
                />
              )}

              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '0.98rem', color: 'var(--text-main)', display: 'block' }}>
                  {item.ItemName}
                </strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Seller: {item.SellerName} ({item.SellerEmail})
                </span>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> Purchased: {item.DateSold}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary-color)', marginTop: '4px' }}>
                  {item.Price === 0 ? 'FREE' : `₹${item.Price}`}
                </div>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedReceipt(item)}
                style={{
                  padding: '8px 14px',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap',
                }}
              >
                <FileText size={16} color="var(--primary-color)" /> View Receipt
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Digital Receipt Modal */}
      {selectedReceipt && (
        <DigitalReceiptModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default MyPurchases;
