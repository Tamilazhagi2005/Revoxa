import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, X } from 'lucide-react';

const ChatToast = ({ toast, onClose }) => {
  const navigate = useNavigate();

  if (!toast || !toast.chatId) return null;

  const handleViewChat = () => {
    navigate(`/chat/${toast.chatId}`);
    if (onClose) onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: '440px',
        backgroundColor: 'var(--surface-color)',
        color: 'var(--text-main)',
        borderRadius: 'var(--radius-md)',
        padding: '16px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
        border: '1.5px solid var(--primary-color)',
        zIndex: 9999,
        animation: 'slideDownToast 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              backgroundColor: 'rgba(22, 163, 74, 0.15)',
              color: 'var(--primary-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <MessageSquare size={20} />
          </div>

          <div>
            <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              💬 New Message
            </div>
            <div style={{ fontWeight: '600', fontSize: '0.95rem', color: 'var(--text-main)', marginTop: '2px' }}>
              {toast.senderName ? `${toast.senderName} sent you a message` : 'New message received'}
            </div>
            {toast.text && (
              <div
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                  marginTop: '4px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '260px',
                }}
              >
                "{toast.text}"
              </div>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '4px',
          }}
        >
          <X size={18} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginTop: '14px', justifyContent: 'flex-end' }}>
        <button
          className="btn-secondary"
          onClick={onClose}
          style={{ width: 'auto', padding: '6px 14px', fontSize: '0.85rem' }}
        >
          Dismiss
        </button>
        <button
          className="btn-primary"
          onClick={handleViewChat}
          style={{ width: 'auto', padding: '6px 16px', fontSize: '0.85rem' }}
        >
          View Chat
        </button>
      </div>

      <style>{`
        @keyframes slideDownToast {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
};

export default ChatToast;
