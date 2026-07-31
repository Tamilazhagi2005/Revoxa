// src/pages/SalesHistory.jsx
import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { fetchSellerSales } from '../services/receiptService';
import DigitalReceiptModal from '../components/DigitalReceiptModal';
import { DollarSign, FileText, ArrowLeft, Calendar, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SalesHistory = () => {
  const { currentUser } = useAppContext();
  const navigate = useNavigate();

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    const loadSales = async () => {
      if (!currentUser?.Email) return;
      const data = await fetchSellerSales(currentUser.Email);
      setSales(data);
      setLoading(false);
    };
    loadSales();
  }, [currentUser]);

  const totalRevenue = sales.reduce((sum, item) => sum + (Number(item.Price) || 0), 0);

  if (!currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Please login to view your sales history.</p>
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
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <DollarSign size={24} color="var(--primary-color)" /> Sales History
          </h1>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Track sold products & issued digital receipts</span>
        </div>
      </div>

      {/* Total Sales Summary Banner */}
      <div
        className="glass-card"
        style={{
          padding: '16px',
          marginBottom: '20px',
          backgroundColor: 'rgba(22, 163, 74, 0.08)',
          border: '1.5px solid rgba(22, 163, 74, 0.3)',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--primary-dark)', textTransform: 'uppercase' }}>
            Total Earned Revenue
          </span>
          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: 'var(--primary-color)' }}>
            ₹{totalRevenue.toLocaleString()}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '600' }}>
            Total Items Sold
          </span>
          <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--text-main)' }}>
            {sales.length} Items
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading sales history...</div>
      ) : sales.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          <DollarSign size={48} color="var(--text-muted)" style={{ margin: '0 auto 12px auto', display: 'block', opacity: 0.5 }} />
          <h3 style={{ margin: 0, color: 'var(--text-main)' }}>No Sales Recorded Yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '6px 0 16px 0' }}>
            When buyers purchase your items, completed transactions will appear here with receipts.
          </p>
          <button onClick={() => navigate('/my-listings')} className="btn-primary" style={{ width: 'auto', padding: '10px 20px', display: 'inline-flex' }}>
            View My Listings
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {sales.map((item) => (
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
                  Buyer: {item.BuyerName} ({item.BuyerEmail})
                </span>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> Sold Date: {item.DateSold}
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

export default SalesHistory;
