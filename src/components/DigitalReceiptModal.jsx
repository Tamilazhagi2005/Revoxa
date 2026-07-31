// src/components/DigitalReceiptModal.jsx
import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Printer, X, ShieldCheck, ShoppingBag } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const DigitalReceiptModal = ({ receipt, onClose }) => {
  const receiptRef = useRef(null);

  if (!receipt) return null;

  const handleDownloadPDF = async () => {
    if (!receiptRef.current) return;
    try {
      const canvas = await html2canvas(receiptRef.current, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Revoxa_Receipt_${receipt.ReceiptNumber}.pdf`);
    } catch (err) {
      console.error('PDF download error:', err);
      window.print();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modalCard}>
        {/* Top Header Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-main)' }}>Official Digital Receipt</h3>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>

        {/* Printable Receipt Container */}
        <div ref={receiptRef} className="glass-card" style={styles.receiptContainer}>
          {/* Revoxa Header */}
          <div style={{ textAlign: 'center', borderBottom: '2px dashed var(--border-color)', paddingBottom: '14px', marginBottom: '14px' }}>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--primary-color)', letterSpacing: '1px' }}>
              REVOXA
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              Sona College Campus Marketplace
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '6px', padding: '4px 10px', borderRadius: '12px', backgroundColor: 'rgba(22, 163, 74, 0.1)', color: '#16A34A', fontSize: '0.75rem', fontWeight: '800' }}>
              <ShieldCheck size={14} /> VERIFIED TRANSACTION RECEIPT
            </div>
          </div>

          {/* Receipt Info Grid */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.82rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Receipt #:</span>
              <br />
              <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>{receipt.ReceiptNumber}</strong>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ color: 'var(--text-muted)' }}>Date:</span>
              <br />
              <strong style={{ color: 'var(--text-main)' }}>{receipt.DateSold}</strong>
            </div>
          </div>

          {/* Product Details Box */}
          <div style={{ display: 'flex', gap: '12px', padding: '10px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-sm)', marginBottom: '14px' }}>
            {receipt.ItemImage && (
              <img
                src={receipt.ItemImage}
                alt={receipt.ItemName}
                style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '6px' }}
              />
            )}
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)', display: 'block' }}>
                {receipt.ItemName}
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Category: {receipt.Category}</span>
              <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary-color)', marginTop: '2px' }}>
                {receipt.Price === 0 ? 'FREE' : `₹${receipt.Price}`}
              </div>
            </div>
          </div>

          {/* Buyer & Seller Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem', paddingBottom: '14px', borderBottom: '1px solid var(--border-color)', marginBottom: '14px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Buyer:</span>
              <br />
              <strong>{receipt.BuyerName}</strong>
              <br />
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{receipt.BuyerEmail}</span>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Seller:</span>
              <br />
              <strong>{receipt.SellerName}</strong>
              <br />
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{receipt.SellerEmail}</span>
            </div>
          </div>

          {/* QR Code & Verification Stamp */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '4px' }}>
                SCAN TO VERIFY
              </div>
              <QRCodeCanvas value={receipt.QRCodeData || receipt.ReceiptNumber} size={64} />
            </div>

            <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Thank you for trading safely on
              <br />
              <strong>Revoxa Campus Marketplace</strong>
            </div>
          </div>
        </div>

        {/* Download & Print Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={handleDownloadPDF}
            style={{ flex: 1, padding: '10px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <Download size={16} /> Download PDF
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handlePrint}
            style={{ flex: 1, padding: '10px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <Printer size={16} /> Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    padding: '16px',
  },
  modalCard: {
    backgroundColor: 'var(--surface-color)',
    borderRadius: 'var(--radius-md)',
    padding: '20px',
    maxWidth: '420px',
    width: '100%',
    boxShadow: 'var(--shadow-lg)',
  },
  receiptContainer: {
    backgroundColor: '#ffffff',
    color: '#1e293b',
    padding: '18px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
  },
};

export default DigitalReceiptModal;
