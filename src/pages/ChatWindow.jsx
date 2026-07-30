import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Send, ArrowLeft } from 'lucide-react';

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase';

const ChatWindow = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { chats, currentUser } = useAppContext();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');

  const bottomRef = useRef(null);

  const chat = chats.find((c) => c.id === chatId);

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
        console.error(error);
      }
    );

    return () => unsubscribe();
  }, [chatId]);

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

  const isBuyer = currentUser.Email === chat.BuyerEmail;
  const otherPersonName = isBuyer ? chat.SellerName : chat.BuyerName;

  const handleSend = async (e) => {
    e.preventDefault();

    if (!inputText.trim()) return;

    const textToSend = inputText;
    setInputText('');

    try {
      await addDoc(collection(db, 'Chats', chatId, 'Messages'), {
        Sender: currentUser.Email,
        Text: textToSend,
        Timestamp: serverTimestamp(),
      });

      await updateDoc(doc(db, 'Chats', chatId), {
        LastMessage: textToSend,
        LastMessageTimestamp: serverTimestamp(),
      });
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          <ArrowLeft size={22} color="var(--text-main)" />
        </button>

        <div>
          <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.1rem' }}>
            {otherPersonName}
          </h3>

          <span style={styles.subText}>{chat.ItemName}</span>
        </div>
      </div>

      <div style={styles.messagesArea}>
        {messages.length === 0 ? (
          <div style={styles.emptyState}>No messages yet. Send a message to start conversation.</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.Sender === currentUser.Email;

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
                  }}
                >
                  {msg.Text}
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} style={styles.inputArea}>
        <input
          type="text"
          placeholder="Type a message..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="input-field"
          style={styles.input}
        />

        <button type="submit" className="btn-primary" style={styles.sendBtn}>
          <Send size={18} />
        </button>
      </form>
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
    padding: '15px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--surface-color)',
  },

  backBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },

  subText: {
    fontSize: '0.8rem',
    color: 'var(--primary-color)',
    fontWeight: '600',
  },

  messagesArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '15px',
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
    maxWidth: '75%',
  },

  bubble: {
    padding: '10px 14px',
    borderRadius: '18px',
    fontSize: '0.95rem',
    lineHeight: '1.4',
    wordBreak: 'break-word',
  },

  inputArea: {
    display: 'flex',
    gap: '10px',
    padding: '12px',
    borderTop: '1px solid var(--border-color)',
    backgroundColor: 'var(--surface-color)',
  },

  input: {
    flex: 1,
    borderRadius: '20px',
  },

  sendBtn: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
};

export default ChatWindow;