import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import EmptyState from '../components/EmptyState';
import LoadingScreen from '../components/LoadingScreen';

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
      <h2
        style={{
          marginBottom: '20px',
          color: 'var(--primary-dark)',
        }}
      >
        My Chats
      </h2>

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
            gap: '10px',
          }}
        >
          {myChats.map((chat) => {
            const isBuyer = currentUser.Email === chat.BuyerEmail;
            const otherName = isBuyer ? chat.SellerName : chat.BuyerName;

            return (
              <div
                key={chat.id}
                className="glass-card"
                style={{
                  padding: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
                onClick={() => navigate(`/chat/${chat.id}`)}
              >
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--primary-color)',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '700',
                    fontSize: '1.1rem',
                  }}
                >
                  {otherName?.charAt(0) || 'U'}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                    <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>{otherName}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: '600' }}>
                      {chat.ItemName}
                    </span>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.85rem',
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {chat.LastMessage || 'Start conversation...'}
                  </p>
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