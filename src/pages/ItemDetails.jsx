import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { BadgeCheck, MapPin, MessageSquare, ArrowLeft } from 'lucide-react';
import ItemCard from '../components/ItemCard';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  doc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

const ItemDetails = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const { items, currentUser } = useAppContext();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUnavailable, setIsUnavailable] = useState(false);

  useEffect(() => {
    // First check if item is in active items context
    const foundInContext = items.find((i) => i.id === itemId);
    if (foundInContext) {
      const st = (foundInContext.Status || foundInContext.status || '').toLowerCase();
      const isSold = foundInContext.Sold === true || foundInContext.sold === true || st === 'sold';
      if (isSold) {
        setIsUnavailable(true);
        setItem(null);
      } else {
        setItem(foundInContext);
        setIsUnavailable(false);
      }
      setLoading(false);
      return;
    }

    // If not found in active items context, fetch directly from Firestore to check if sold or deleted
    const fetchDoc = async () => {
      try {
        const docRef = doc(db, 'Items', itemId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() };
          const st = (data.Status || data.status || '').toLowerCase();
          const isSold = data.Sold === true || data.sold === true || st === 'sold';

          if (isSold) {
            setIsUnavailable(true);
            setItem(null);
          } else {
            setItem(data);
            setIsUnavailable(false);
          }
        } else {
          setIsUnavailable(true);
          setItem(null);
        }
      } catch (err) {
        console.error('Fetch item error:', err);
        setIsUnavailable(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDoc();
  }, [itemId, items]);

  if (loading) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading item details...</p>
      </div>
    );
  }

  if (isUnavailable || !item) {
    return (
      <div
        className="page-container flex-row-center"
        style={{ minHeight: '60vh', flexDirection: 'column', gap: '15px', textAlign: 'center' }}
      >
        <h2 style={{ color: 'var(--text-muted)', fontSize: '1.4rem' }}>
          This item is no longer available.
        </h2>
        <button
          onClick={() => navigate('/home')}
          className="btn-primary"
          style={{ width: 'auto', padding: '10px 24px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={18} /> Back to Marketplace
        </button>
      </div>
    );
  }

  const recommendedItems = items
    .filter((i) => i.Category === item.Category && i.id !== item.id)
    .slice(0, 2);

  const handleChat = async () => {
    if (!currentUser) {
      alert('Please login first.');
      navigate('/login');
      return;
    }

    if (currentUser.Email === item.SellerEmail) {
      alert('You cannot chat with yourself.');
      return;
    }

    try {
      const q = query(
        collection(db, 'Chats'),
        where('ItemID', '==', item.id),
        where('BuyerEmail', '==', currentUser.Email)
      );

      const existingChats = await getDocs(q);

      if (!existingChats.empty) {
        const existingChat = existingChats.docs[0];
        navigate(`/chat/${existingChat.id}`);
        return;
      }

      const chatRef = await addDoc(collection(db, 'Chats'), {
        ItemID: item.id,
        ItemName: item.ItemName,

        SellerEmail: item.SellerEmail,
        SellerName: item.SellerName,
        SellerDepartment: item.SellerDepartment || '',

        BuyerEmail: currentUser.Email,
        BuyerName: currentUser.Name,
        BuyerDepartment: currentUser.Department || '',
        BuyerYear: currentUser.GraduatingYear || '',

        LastMessage: 'Hi, is this still available?',
        UpdatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'Chats', chatRef.id, 'Messages'), {
        Sender: currentUser.Email,
        SenderName: currentUser.Name,
        Text: 'Hi, is this still available?',
        Timestamp: serverTimestamp(),
      });

      navigate(`/chat/${chatRef.id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to create chat.');
    }
  };

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <button
        onClick={() => navigate(-1)}
        className="btn-secondary"
        style={{
          width: 'auto',
          padding: '8px 16px',
          marginBottom: '15px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div style={styles.imageContainer}>
        <img
          src={item.Image || 'https://via.placeholder.com/400'}
          alt={item.ItemName}
          style={styles.image}
        />
      </div>

      <div className="glass-card" style={styles.detailsCard}>
        <div className="flex-row-between" style={{ marginBottom: '10px' }}>
          <span style={styles.category}>{item.Category}</span>
          <span style={styles.condition}>{item.Condition}</span>
        </div>

        <h1 style={styles.title}>{item.ItemName}</h1>

        <div style={styles.priceRow}>
          <span style={styles.price}>
            {item.Price === 0 || item.FreecycleTag ? 'FREE' : `₹${item.Price}`}
          </span>

          {item.FreecycleTag && <span style={styles.freeBadge}>Freecycle</span>}
        </div>

        <p style={styles.description}>{item.Description}</p>

        <div style={styles.locationRow}>
          <MapPin size={18} color="var(--primary-color)" />
          <span>
            Meeting Point: {item.PickupLocation}
            {item.DepartmentPickup ? ` (${item.DepartmentPickup})` : ''}
          </span>
        </div>
      </div>

      <div className="glass-card" style={styles.sellerCard}>
        <h3>Seller Details</h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={styles.avatar}>{item.SellerName?.charAt(0)}</div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{item.SellerName}</span>
              {item.VerifiedBadge && <BadgeCheck size={16} color="var(--primary-color)" />}
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {item.SellerDepartment} • ★ {item.SellerRating}
            </div>
          </div>
        </div>

        <button
          className="btn-primary"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginTop: '20px',
          }}
          onClick={handleChat}
        >
          <MessageSquare size={18} />
          Chat with Seller
        </button>
      </div>

      {recommendedItems.length > 0 && (
        <div style={{ marginTop: '30px' }}>
          <h3>Similar Items</h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '15px',
            }}
          >
            {recommendedItems.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  imageContainer: {
    width: '100%',
    height: '250px',
    borderRadius: '16px',
    overflow: 'hidden',
    marginBottom: '15px',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  detailsCard: {
    padding: '20px',
    marginBottom: '15px',
  },
  category: {
    fontSize: '0.8rem',
    color: 'var(--primary-color)',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  condition: {
    background: 'var(--border-color)',
    color: 'var(--text-secondary)',
    padding: '4px 8px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  title: {
    fontSize: '1.4rem',
    color: 'var(--text-main)',
  },
  priceRow: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  price: {
    fontSize: '1.6rem',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  freeBadge: {
    background: 'var(--primary-color)',
    color: 'white',
    padding: '4px 8px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
    fontWeight: 'bold',
  },
  description: {
    marginTop: '10px',
    color: 'var(--text-main)',
    lineHeight: '1.5',
  },
  locationRow: {
    display: 'flex',
    gap: '8px',
    marginTop: '15px',
    color: 'var(--text-secondary)',
  },
  sellerCard: {
    padding: '20px',
  },
  avatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    background: 'var(--primary-color)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.2rem',
  },
};

export default ItemDetails;