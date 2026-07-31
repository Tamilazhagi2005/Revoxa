import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';

const formatTimestamp = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const ChatList = () => {
  const { chats, currentUser, loadingChats } = useAppContext();
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <div
        className="page-container flex-row-center"
        style={{
          flexDirection: 'column',
          gap: '15px',
          minHeight: '60vh',
        }}
      >
        <p style={{ color: 'var(--text-muted)' }}>Please login to view chats.</p>
        <button
          onClick={() => navigate('/login')}
          className="btn-primary"
          style={{ width: '200px' }}
        >
          Login
        </button>
      </div>
    );
  }

  if (loadingChats) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <LoadingScreen message="Loading your conversations..." />
      </div>
    );
  }

  const myChats = chats.filter(
    (chat) =>
      chat.BuyerEmail === currentUser.Email ||
      chat.SellerEmail === currentUser.Email
  );

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2
          style={{
            margin: 0,
            color: 'var(--primary-dark)',
          }}
        >
          My Chats
        </h2>
        {myChats.length > 0 && (
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>
            {myChats.length} {myChats.length === 1 ? 'conversation' : 'conversations'}
          </span>
        )}
      </div>

      {myChats.length === 0 ? (
        <EmptyState
          title="No chats yet"
          subtitle="When you message a seller or buyers contact you, your conversations will appear here."
          actionButton={
            <button
              onClick={() => navigate('/home')}
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 20px' }}
            >
              Browse Marketplace
            </button>
          }
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {myChats.map((chat) => {
            const isBuyer = currentUser.Email === chat.BuyerEmail;
            const otherName = isBuyer ? chat.SellerName : chat.BuyerName;
            const unreadCount = isBuyer ? (chat.UnreadCount_Buyer || 0) : (chat.UnreadCount_Seller || 0);
            const timeFormatted = formatTimestamp(chat.LastMessageTimestamp || chat.UpdatedAt);

            return (
              <div
                key={chat.id}
                className="glass-card"
                style={{
                  padding: '16px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  position: 'relative',
                  borderLeft: unreadCount > 0 ? '4px solid var(--primary-color)' : '1px solid var(--border-color)',
                  backgroundColor: unreadCount > 0 ? 'var(--light-green)' : 'var(--glass-bg)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onClick={() => navigate(`/chat/${chat.id}`)}
              >
                {/* Profile Picture Avatar */}
                <div style={{ position: 'relative' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-color)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '700',
                      fontSize: '1.2rem',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                    }}
                  >
                    {otherName?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
                    <span style={{ fontWeight: unreadCount > 0 ? '800' : '700', fontSize: '0.98rem', color: 'var(--text-main)' }}>
                      {otherName}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: unreadCount > 0 ? 'var(--primary-color)' : 'var(--text-muted)', fontWeight: unreadCount > 0 ? '700' : '500' }}>
                      {timeFormatted}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.86rem',
                        color: unreadCount > 0 ? 'var(--text-main)' : 'var(--text-muted)',
                        fontWeight: unreadCount > 0 ? '600' : '400',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        flex: 1,
                      }}
                    >
                      {chat.LastMessage || 'Start conversation...'}
                    </p>

                    {unreadCount > 0 && (
                      <span
                        style={{
                          backgroundColor: 'var(--primary-color)',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: '800',
                          borderRadius: '9999px',
                          minWidth: '20px',
                          height: '20px',
                          padding: '0 6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </div>

                  <div style={{ marginTop: '4px', fontSize: '0.72rem', color: 'var(--primary-color)', fontWeight: '600' }}>
                    📦 {chat.ItemName}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ChatList;