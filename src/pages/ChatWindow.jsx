import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Send, ArrowLeft, Check, CheckCheck, Volume2, VolumeX } from 'lucide-react';

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  getDocs,
  where,
  increment,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase';

import { moderateUserContent } from '../services/moderationService';
import ContentModerationModal from '../components/ContentModerationModal';

const sanitizeEmailKey = (email) => (email ? email.replace(/[^a-zA-Z0-9]/g, '_') : '');

const formatLastSeen = (lastSeenStr) => {
  if (!lastSeenStr) return 'Offline';
  const date = new Date(lastSeenStr);
  const now = new Date();
  const diffMins = Math.floor((now - date) / (1000 * 60));

  if (diffMins < 2) return 'Just now';
  if (diffMins < 60) return `Last seen ${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Last seen ${diffHours}h ago`;
  return `Last seen ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
};

const ChatWindow = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { chats, currentUser, muteSound, setMuteSound } = useAppContext();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [otherUserStatus, setOtherUserStatus] = useState({ online: false, lastSeen: '' });
  const [isModerating, setIsModerating] = useState(false);
  const [moderationResult, setModerationResult] = useState(null);

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const chat = chats.find((c) => c.id === chatId);
  const isBuyer = currentUser?.Email === chat?.BuyerEmail;
  const otherPersonEmail = isBuyer ? chat?.SellerEmail : chat?.BuyerEmail;
  const otherPersonName = isBuyer ? chat?.SellerName : chat?.BuyerName;

  // Auto-mark messages as read when opening chat
  useEffect(() => {
    if (!chatId || !currentUser?.Email || !chat) return;

    const markAsRead = async () => {
      try {
        const chatRef = doc(db, 'Chats', chatId);
        const updatePayload = isBuyer
          ? { UnreadCount_Buyer: 0 }
          : { UnreadCount_Seller: 0 };

        await updateDoc(chatRef, updatePayload);

        // Mark unread subcollection messages as seen
        const msgsQuery = query(
          collection(db, 'Chats', chatId, 'Messages'),
          where('Sender', '!=', currentUser.Email)
        );

        const unreadSnaps = await getDocs(msgsQuery);
        unreadSnaps.docs.forEach((msgDoc) => {
          if (msgDoc.data().Status !== 'seen') {
            updateDoc(msgDoc.ref, {
              Status: 'seen',
              ReadAt: new Date().toISOString(),
            }).catch(() => {});
          }
        });
      } catch (err) {
        console.warn('Mark as read error:', err);
      }
    };

    markAsRead();
  }, [chatId, currentUser?.Email, isBuyer, chat]);

  // Listen to messages subcollection
  useEffect(() => {
    if (!chatId) return;

    const q = query(
      collection(db, 'Chats', chatId, 'Messages'),
      orderBy('Timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const msgs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setMessages(msgs);
      },
      (error) => {
        console.error('Messages listener error:', error);
      }
    );

    return () => unsubscribe();
  }, [chatId]);

  // Listen to other user's online status
  useEffect(() => {
    if (!otherPersonEmail) return;

    const q = query(collection(db, 'Users'), where('Email', '==', otherPersonEmail));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const uData = snap.docs[0].data();
          setOtherUserStatus({
            online: uData.OnlineStatus === 'online',
            lastSeen: uData.LastSeen || '',
          });
        }
      },
      (err) => console.warn('User status listener error:', err)
    );

    return () => unsubscribe();
  }, [otherPersonEmail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages]);

  if (!currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Please login first.</p>
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh', flexDirection: 'column', gap: '15px' }}>
        <p style={{ color: 'var(--text-muted)' }}>Chat not found.</p>
        <button onClick={() => navigate('/chats')} className="btn-primary" style={{ width: 'auto', padding: '10px 20px' }}>
          Back to Chats
        </button>
      </div>
    );
  }

  // Handle typing indicator updates
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (!chatId || !currentUser?.Email) return;

    const myKey = sanitizeEmailKey(currentUser.Email);
    const chatRef = doc(db, 'Chats', chatId);

    updateDoc(chatRef, { [`Typing_${myKey}`]: true }).catch(() => {});

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      updateDoc(chatRef, { [`Typing_${myKey}`]: false }).catch(() => {});
    }, 2500);
  };

  const handleSend = async (e, textOverride = null) => {
    if (e) e.preventDefault();

    const rawText = textOverride || inputText;
    if (!rawText.trim()) return;

    const textToSend = rawText.trim();

    // AI Toxic Content Detection Check
    setIsModerating(true);
    const modRes = await moderateUserContent({
      text: textToSend,
      contentType: 'chat',
      userUID: currentUser?.uid || currentUser?.Email,
      userEmail: currentUser?.Email,
    });
    setIsModerating(false);

    if (modRes.status !== 'Safe') {
      setModerationResult(modRes);
      return;
    }

    await sendMessageToFirestore(textToSend);
  };

  const sendMessageToFirestore = async (textToSend) => {
    setInputText('');
    setModerationResult(null);

    const myKey = sanitizeEmailKey(currentUser.Email);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      // 1. Add message document
      await addDoc(collection(db, 'Chats', chatId, 'Messages'), {
        Sender: currentUser.Email,
        SenderName: currentUser.Name || 'User',
        Text: textToSend,
        Status: 'sent',
        Timestamp: serverTimestamp(),
      });

      // 2. Update conversation document with unread counts
      const chatRef = doc(db, 'Chats', chatId);
      const updatePayload = {
        LastMessage: textToSend,
        LastMessageSender: currentUser.Email,
        LastMessageTimestamp: serverTimestamp(),
        UpdatedAt: serverTimestamp(),
        [`Typing_${myKey}`]: false,
      };

      if (isBuyer) {
        updatePayload.UnreadCount_Seller = increment(1);
      } else {
        updatePayload.UnreadCount_Buyer = increment(1);
      }

      await updateDoc(chatRef, updatePayload);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const isOtherTyping = Boolean(chat?.[`Typing_${sanitizeEmailKey(otherPersonEmail)}`]);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          <ArrowLeft size={22} color="var(--text-main)" />
        </button>

        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-color)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '700',
            fontSize: '1rem',
            flexShrink: 0,
          }}
        >
          {otherPersonName?.charAt(0)?.toUpperCase() || 'U'}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1rem', fontWeight: '700' }}>
              {otherPersonName}
            </h3>
            {otherUserStatus.online && (
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#22C55E',
                  display: 'inline-block',
                }}
              />
            )}
          </div>

          <div style={{ fontSize: '0.75rem', color: isOtherTyping ? 'var(--primary-color)' : 'var(--text-muted)', fontWeight: isOtherTyping ? '700' : '500' }}>
            {isOtherTyping
              ? 'Typing...'
              : otherUserStatus.online
              ? '🟢 Online'
              : formatLastSeen(otherUserStatus.lastSeen)}
          </div>
        </div>

        {/* Sound Mute Toggle Button */}
        <button
          onClick={() => setMuteSound(!muteSound)}
          title={muteSound ? 'Unmute sounds' : 'Mute sounds'}
          style={{
            background: 'none',
            border: 'none',
            color: muteSound ? 'var(--text-muted)' : 'var(--primary-color)',
            cursor: 'pointer',
            padding: '6px',
          }}
        >
          {muteSound ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {/* Item Context Banner */}
      <div
        style={{
          padding: '8px 16px',
          backgroundColor: 'var(--light-green)',
          color: 'var(--primary-dark)',
          fontSize: '0.8rem',
          fontWeight: '600',
          borderBottom: '1px solid rgba(22, 163, 74, 0.2)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>📦 Listing: <strong>{chat.ItemName}</strong></span>
        <button
          onClick={() => navigate(`/item/${chat.ItemID}`)}
          style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer' }}
        >
          View Item →
        </button>
      </div>

      {/* Messages Area */}
      <div style={styles.messagesArea}>
        {messages.length === 0 ? (
          <div style={styles.emptyState}>No messages yet. Send a message to start conversation.</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.Sender === currentUser.Email;
            const timeStr = msg.Timestamp?.toDate
              ? msg.Timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';

            return (
              <div
                key={msg.id}
                style={{
                  ...styles.messageBlock,
                  alignSelf: isMe ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    ...styles.bubble,
                    backgroundColor: isMe ? 'var(--primary-color)' : 'var(--border-color)',
                    color: isMe ? '#ffffff' : 'var(--text-main)',
                    borderBottomRightRadius: isMe ? '4px' : '18px',
                    borderBottomLeftRadius: isMe ? '18px' : '4px',
                  }}
                >
                  <div>{msg.Text}</div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: '4px',
                      marginTop: '4px',
                      fontSize: '0.68rem',
                      opacity: 0.85,
                      color: isMe ? '#ffffff' : 'var(--text-muted)',
                    }}
                  >
                    <span>{timeStr}</span>
                    {isMe && (
                      <span>
                        {msg.Status === 'seen' ? (
                          <CheckCheck size={14} color="#22C55E" />
                        ) : msg.Status === 'delivered' ? (
                          <CheckCheck size={14} />
                        ) : (
                          <Check size={14} />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {isOtherTyping && (
          <div style={{ alignSelf: 'flex-start', margin: '4px 0' }}>
            <div
              style={{
                backgroundColor: 'var(--border-color)',
                color: 'var(--text-muted)',
                padding: '8px 14px',
                borderRadius: '18px',
                fontSize: '0.82rem',
                fontWeight: '600',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>{otherPersonName} is typing</span>
              <span className="dot-pulse">...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} style={styles.inputArea}>
        <input
          type="text"
          placeholder={isModerating ? "Moderating message with AI..." : "Type a message..."}
          value={inputText}
          onChange={handleInputChange}
          className="input-field"
          style={styles.input}
          disabled={isModerating}
        />

        <button type="submit" className="btn-primary" style={styles.sendBtn} disabled={!inputText.trim() || isModerating}>
          <Send size={18} />
        </button>
      </form>

      {/* Moderation Safety Check Modal */}
      <ContentModerationModal
        moderationResult={moderationResult}
        onClose={() => setModerationResult(null)}
        onApplySuggestion={(suggestedText) => {
          setInputText(suggestedText);
          setModerationResult(null);
          handleSend(null, suggestedText);
        }}
        onProceedAnyway={
          moderationResult?.status === 'Warning'
            ? () => sendMessageToFirestore(inputText)
            : null
        }
      />

      <style>{`
        .dot-pulse {
          animation: pulseDots 1.4s infinite;
        }
        @keyframes pulseDots {
          0% { opacity: 0.2; }
          50% { opacity: 1; }
          100% { opacity: 0.2; }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: 'var(--bg-color)',
  },

  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--surface-color)',
  },

  backBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '4px',
  },

  messagesArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '16px',
    overflowY: 'auto',
  },

  emptyState: {
    textAlign: 'center',
    marginTop: '40px',
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
  },

  messageBlock: {
    display: 'flex',
    maxWidth: '78%',
  },

  bubble: {
    padding: '10px 14px',
    borderRadius: '18px',
    fontSize: '0.95rem',
    lineHeight: '1.4',
    wordBreak: 'break-word',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  },

  inputArea: {
    display: 'flex',
    gap: '10px',
    padding: '12px 16px',
    borderTop: '1px solid var(--border-color)',
    backgroundColor: 'var(--surface-color)',
  },

  input: {
    flex: 1,
    borderRadius: '20px',
    paddingLeft: '16px',
  },

  sendBtn: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
};

export default ChatWindow;