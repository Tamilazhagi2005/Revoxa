import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  updateDoc,
  where,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../firebase';
import { playNotificationSound } from '../utils/sound';

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

const normalizeUser = (user) => {
  if (!user) return null;
  return {
    ItemsReused: 0,
    PointsEarned: 0,
    ItemsSold: 0,
    SellerRating: 5.0,
    TotalReviews: 0,
    Name: '',
    Email: '',
    Department: '',
    GraduatingYear: '',
    VerifiedCollegeEmail: false,
    ...user,
  };
};

export const AppProvider = ({ children }) => {
  const [currentUser, _setCurrentUser] = useState(null);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [muteSound, setMuteSound] = useState(localStorage.getItem('muteSound') === 'true');
  const [chatToast, setChatToast] = useState(null);

  const setCurrentUser = (value) => {
    _setCurrentUser((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      return normalizeUser(next);
    });
  };

  const [items, setItems] = useState([]);
  const [chats, setChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    } catch {
      return [];
    }
  });

  const initialLoadRef = useRef(true);
  const prevChatsMapRef = useRef(new Map());

  // Request browser notification permission
  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (err) {
        console.warn('Notification permission request failed:', err);
      }
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          setCurrentUser(null);
          setWishlistIds([]);
          return;
        }

        const profileRef = doc(db, 'Users', user.uid);
        const profileSnap = await getDoc(profileRef);
        let profileData = profileSnap.exists() ? profileSnap.data() : null;

        if (user.emailVerified && profileData && !profileData.VerifiedCollegeEmail) {
          try {
            await updateDoc(profileRef, { VerifiedCollegeEmail: true });
            profileData = { ...profileData, VerifiedCollegeEmail: true };
          } catch (updateError) {
            console.warn('Failed to update user verification state:', updateError);
          }
        }

        setCurrentUser({
          UserID: user.uid,
          uid: user.uid,
          Email: user.email || '',
          Name: profileData?.Name || user.displayName || '',
          Department: profileData?.Department || '',
          GraduatingYear: profileData?.GraduatingYear || '',
          VerifiedCollegeEmail: Boolean(user.emailVerified),
          VerifiedBadge: profileData?.VerifiedBadge || false,
          SellerRating: profileData?.SellerRating || 5.0,
          TotalReviews: profileData?.TotalReviews || 0,
          CreatedAt: profileData?.CreatedAt || new Date().toISOString(),
          ...profileData,
        });

        // Set user online status
        try {
          await updateDoc(profileRef, {
            OnlineStatus: 'online',
            LastSeen: new Date().toISOString(),
          });
        } catch (e) {
          console.warn('Failed to update online status:', e);
        }
      } catch (error) {
        console.error('Unable to sync authenticated user:', error);
        setCurrentUser(null);
      } finally {
        setAuthInitializing(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Real-time Wishlist listener for logged-in user
  useEffect(() => {
    const uid = auth.currentUser?.uid || currentUser?.UserID || currentUser?.uid;
    if (!uid) {
      setWishlistIds([]);
      return;
    }

    const wishlistRef = collection(db, 'Users', uid, 'Wishlist');
    const unsubscribe = onSnapshot(
      wishlistRef,
      (snap) => {
        const ids = snap.docs.map((d) => d.id);
        setWishlistIds(ids);
      },
      (err) => console.warn('Wishlist listener error:', err)
    );

    return () => unsubscribe();
  }, [currentUser?.UserID, currentUser?.uid]);

  // Wishlist toggle handler with isolated secondary updates and robust error handling
  const toggleWishlist = async (item) => {
    const uid = auth.currentUser?.uid || currentUser?.UserID || currentUser?.uid;

    if (!uid) {
      alert('Please login to add items to your wishlist.');
      return;
    }

    if (!item?.id) return;

    const wishDocRef = doc(db, 'Users', uid, 'Wishlist', item.id);
    const itemRef = doc(db, 'Items', item.id);

    const isFav = wishlistIds.includes(item.id);

    // 1. Instant Optimistic UI state update
    setWishlistIds((prev) =>
      isFav ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );

    try {
      if (isFav) {
        // Delete from user's wishlist subcollection
        await deleteDoc(wishDocRef);

        // Secondary counter update (isolated)
        try {
          await updateDoc(itemRef, { SavedCount: increment(-1) });
        } catch (e) {
          // Non-blocking secondary count update error
        }
      } else {
        // Add to user's wishlist subcollection
        const payload = {
          ItemID: item.id,
          id: item.id,
          ItemName: item.ItemName || '',
          Price: Number(item.Price) || 0,
          Image: item.Image || '',
          Category: item.Category || '',
          SellerName: item.SellerName || '',
          SellerDepartment: item.SellerDepartment || '',
          AddedAt: serverTimestamp(),
        };

        await setDoc(wishDocRef, payload, { merge: true });

        // Secondary counter update (isolated)
        try {
          await updateDoc(itemRef, { SavedCount: increment(1) });
        } catch (e) {
          // Non-blocking secondary count update error
        }
      }
    } catch (err) {
      console.error('Wishlist toggle error:', err);
      // Rollback optimistic state only if primary wishlist doc write failed
      setWishlistIds((prev) =>
        isFav ? [...prev, item.id] : prev.filter((id) => id !== item.id)
      );
    }
  };

  // Add to Recently Viewed
  const addToRecentlyViewed = (item) => {
    if (!item?.id) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((i) => i.id !== item.id);
      const updated = [{ ...item, viewedAt: new Date().toISOString() }, ...filtered].slice(0, 20);
      try {
        localStorage.setItem('recentlyViewed', JSON.stringify(updated));
      } catch (e) {
        console.warn('LocalStorage save error:', e);
      }
      return updated;
    });
  };

  // Update online status on tab focus/blur/unload
  useEffect(() => {
    const uid = auth.currentUser?.uid || currentUser?.UserID || currentUser?.uid;
    if (!uid) return;

    const profileRef = doc(db, 'Users', uid);

    const setOnline = () => {
      updateDoc(profileRef, { OnlineStatus: 'online', LastSeen: new Date().toISOString() }).catch(() => {});
    };

    const setOffline = () => {
      updateDoc(profileRef, { OnlineStatus: 'offline', LastSeen: new Date().toISOString() }).catch(() => {});
    };

    window.addEventListener('focus', setOnline);
    window.addEventListener('blur', setOffline);
    window.addEventListener('beforeunload', setOffline);

    return () => {
      window.removeEventListener('focus', setOnline);
      window.removeEventListener('blur', setOffline);
      window.removeEventListener('beforeunload', setOffline);
    };
  }, [currentUser?.UserID, currentUser?.uid]);

  // Firestore active items listener
  useEffect(() => {
    const q = query(
      collection(db, 'Items'),
      where('Status', 'in', ['Active', 'active', 'Reserved', 'reserved'])
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const itemData = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((item) => {
            const st = (item.Status || item.status || '').toLowerCase();
            const isSold = item.Sold === true || item.sold === true || st === 'sold';
            return !isSold;
          });

        const sortedItems = [...itemData].sort((a, b) => {
          const aTime = a.DatePosted?.toDate ? a.DatePosted.toDate() : new Date(a.DatePosted || 0);
          const bTime = b.DatePosted?.toDate ? b.DatePosted.toDate() : new Date(b.DatePosted || 0);
          return bTime - aTime;
        });

        setItems(sortedItems);
      },
      (error) => {
        console.error('Item listener error:', error);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('muteSound', muteSound ? 'true' : 'false');
  }, [muteSound]);

  // Real-time Chat Listeners & Notification Trigger Logic
  useEffect(() => {
    let unsubscribes = [];

    const setupListeners = (email) => {
      if (!email) return;

      const qBuyer = query(
        collection(db, 'Chats'),
        where('BuyerEmail', '==', email)
      );

      const qSeller = query(
        collection(db, 'Chats'),
        where('SellerEmail', '==', email)
      );

      const map = new Map();

      const processChats = (snapshot) => {
        snapshot.docs.forEach((d) => {
          const chatData = { id: d.id, ...d.data() };
          map.set(d.id, chatData);
        });

        const merged = Array.from(map.values()).sort((a, b) => {
          const isBuyerA = email === a.BuyerEmail;
          const isBuyerB = email === b.BuyerEmail;
          const unreadA = isBuyerA ? (a.UnreadCount_Buyer || 0) : (a.UnreadCount_Seller || 0);
          const unreadB = isBuyerB ? (b.UnreadCount_Buyer || 0) : (b.UnreadCount_Seller || 0);

          if (unreadA !== unreadB) {
            return unreadB - unreadA;
          }

          const at = a.UpdatedAt ? (a.UpdatedAt.toMillis?.() || 0) : 0;
          const bt = b.UpdatedAt ? (b.UpdatedAt.toMillis?.() || 0) : 0;
          return bt - at;
        });

        if (!initialLoadRef.current) {
          merged.forEach((chat) => {
            const prev = prevChatsMapRef.current.get(chat.id);
            const isBuyer = email === chat.BuyerEmail;
            const currentUnread = isBuyer ? (chat.UnreadCount_Buyer || 0) : (chat.UnreadCount_Seller || 0);
            const prevUnread = prev ? (isBuyer ? (prev.UnreadCount_Buyer || 0) : (prev.UnreadCount_Seller || 0)) : 0;

            const isNewIncomingMessage =
              chat.LastMessageSender &&
              chat.LastMessageSender !== email &&
              (currentUnread > prevUnread || (!prev && currentUnread > 0));

            if (isNewIncomingMessage) {
              const currentPath = window.location.pathname;
              const activeChatId = currentPath.startsWith('/chat/') ? currentPath.split('/chat/')[1] : null;

              if (activeChatId !== chat.id) {
                const senderName = isBuyer ? chat.SellerName : chat.BuyerName;

                if (!muteSound) {
                  playNotificationSound();
                }

                setChatToast({
                  chatId: chat.id,
                  senderName: senderName || 'User',
                  text: chat.LastMessage || 'New message',
                });

                if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
                  try {
                    const n = new Notification('Revoxa', {
                      body: `${senderName}: ${chat.LastMessage || 'Sent a message'}`,
                      icon: '/logo-icon.png',
                    });
                    n.onclick = () => {
                      window.focus();
                      window.location.href = `/chat/${chat.id}`;
                    };
                  } catch (e) {
                    console.warn('Browser notification error:', e);
                  }
                }
              }
            }
          });
        } else {
          initialLoadRef.current = false;
        }

        const newMap = new Map();
        merged.forEach((c) => newMap.set(c.id, c));
        prevChatsMapRef.current = newMap;

        setChats(merged);
        setLoadingChats(false);
      };

      const unsub1 = onSnapshot(
        qBuyer,
        (snap) => processChats(snap),
        (err) => console.warn('Buyer chat listener error', err)
      );

      const unsub2 = onSnapshot(
        qSeller,
        (snap) => processChats(snap),
        (err) => console.warn('Seller chat listener error', err)
      );

      unsubscribes.push(unsub1, unsub2);
    };

    if (currentUser?.Email) {
      setupListeners(currentUser.Email);
    } else {
      setChats([]);
      setLoadingChats(false);
    }

    return () => {
      unsubscribes.forEach((u) => u && u());
    };
  }, [currentUser?.Email, muteSound]);

  const totalUnreadCount = chats.reduce((sum, chat) => {
    if (!currentUser?.Email) return sum;
    const isBuyer = currentUser.Email === chat.BuyerEmail;
    const count = isBuyer ? (chat.UnreadCount_Buyer || 0) : (chat.UnreadCount_Seller || 0);
    return sum + count;
  }, 0);

  const logout = async () => {
    try {
      const uid = auth.currentUser?.uid || currentUser?.UserID || currentUser?.uid;
      if (uid) {
        updateDoc(doc(db, 'Users', uid), {
          OnlineStatus: 'offline',
          LastSeen: new Date().toISOString(),
        }).catch(() => {});
      }
      await signOut(auth);
    } catch (err) {
      console.warn('Firebase sign out failed:', err);
    }
    setCurrentUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        authInitializing,
        items,
        setItems,
        chats,
        setChats,
        loadingChats,
        totalUnreadCount,
        wishlistIds,
        toggleWishlist,
        recentlyViewed,
        addToRecentlyViewed,
        chatToast,
        setChatToast,
        muteSound,
        setMuteSound,
        logout,
        theme,
        setTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};