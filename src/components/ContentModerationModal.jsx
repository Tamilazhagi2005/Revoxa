// src/components/ContentModerationModal.jsx
import React from 'react';
import { ShieldAlert, AlertTriangle, Check, Sparkles, X } from 'lucide-react';

const ContentModerationModal = ({
  moderationResult,
  onClose,
  onApplySuggestion,
  onProceedAnyway,
}) => {
  if (!moderationResult || moderationResult.status === 'Safe') return null;

  const isBlocked = moderationResult.status === 'Blocked';

  return (
    <div style={styles.overlay}>
      <div className="glass-card" style={styles.modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {isBlocked ? (
              <ShieldAlert size={26} color="#EF4444" />
            ) : (
              <AlertTriangle size={26} color="#F59E0B" />
            )}
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
              {isBlocked ? 'Content Blocked by AI Safety' : 'Content Safety Warning'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Safety Score */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 14px',
            borderRadius: '9999px',
            fontSize: '0.85rem',
            fontWeight: '800',
            marginBottom: '16px',
            backgroundColor: isBlocked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            color: isBlocked ? '#EF4444' : '#D97706',
          }}
        >
          {isBlocked ? '🔴 Blocked' : '🟡 Warning'} • Content Safety: {moderationResult.safetyScore} / 100
        </div>

        {/* Reason & Category */}
        <div style={{ marginBottom: '14px', fontSize: '0.88rem', lineHeight: '1.4', color: 'var(--text-main)' }}>
          <strong>Category:</strong> {moderationResult.detectedCategory}
          <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)' }}>
            {moderationResult.reason}
          </p>
        </div>

        {/* Blocked Words Highlight */}
        {moderationResult.blockedWords && moderationResult.blockedWords.length > 0 && (
          <div style={{ marginBottom: '14px', padding: '10px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#EF4444', textTransform: 'uppercase' }}>
              Flagged Words / Terms:
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
              {moderationResult.blockedWords.map((word, idx) => (
                <span key={idx} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', color: '#EF4444', padding: '2px 8px', borderRadius: '4px', fontSize: '0.78rem', fontWeight: '700' }}>
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* AI Suggested Polite Rewrite */}
        {moderationResult.suggestedText && (
          <div
            style={{
              padding: '12px',
              backgroundColor: 'rgba(22, 163, 74, 0.08)',
              border: '1px solid rgba(22, 163, 74, 0.3)',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '18px',
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
              <Sparkles size={14} color="var(--primary-color)" /> AI Suggested Polite Version:
            </div>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-main)', fontStyle: 'italic' }}>
              "{moderationResult.suggestedText}"
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {moderationResult.suggestedText && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onApplySuggestion(moderationResult.suggestedText)}
              style={{ flex: 1, minWidth: '150px', padding: '10px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            >
              <Check size={16} /> Apply AI Rewrite
            </button>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            style={{ flex: 1, minWidth: '110px', padding: '10px', fontSize: '0.85rem' }}
          >
            Edit Content
          </button>

          {!isBlocked && onProceedAnyway && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onProceedAnyway}
              style={{ padding: '10px', fontSize: '0.85rem', color: '#D97706' }}
            >
              Proceed Anyway
            </button>
          )}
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
    backgroundColor: 'rgba(0,0,0,0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1100,
    padding: '20px',
  },
  modal: {
    backgroundColor: 'var(--surface-color)',
    borderRadius: 'var(--radius-md)',
    padding: '20px',
    maxWidth: '480px',
    width: '100%',
    boxShadow: 'var(--shadow-lg)',
  },
};

export default ContentModerationModal;
