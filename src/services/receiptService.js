// src/services/receiptService.js
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy } from 'firebase/firestore';

/**
 * Generate a unique Revoxa Digital Receipt Number
 */
export const generateReceiptNumber = () => {
  const year = new Date().getFullYear();
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `RVX-${year}-${randomStr}`;
};

/**
 * Automatically create and store a Digital Receipt in Firestore when item is sold
 */
export const createReceiptForSale = async ({ item, buyer, seller }) => {
  if (!item) return null;

  const receiptNumber = generateReceiptNumber();
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const receiptData = {
    ReceiptNumber: receiptNumber,
    ItemID: item.id || '',
    ItemName: item.ItemName || 'Product',
    ItemImage: item.Image || '',
    Category: item.Category || 'General',
    Price: Number(item.Price || 0),
    BuyerUID: buyer?.uid || buyer?.Email || '',
    BuyerEmail: buyer?.Email || item.BuyerEmail || '',
    BuyerName: buyer?.Name || item.BuyerName || 'Buyer',
    SellerUID: seller?.uid || seller?.Email || '',
    SellerEmail: seller?.Email || item.SellerEmail || '',
    SellerName: seller?.Name || item.SellerName || 'Seller',
    DateSold: dateStr,
    QRCodeData: `REVOXA-VERIFIED-RECEIPT:${receiptNumber}:${item.id}`,
    CreatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, 'Receipts'), receiptData);
    return { id: docRef.id, ...receiptData };
  } catch (err) {
    console.error('Error creating digital receipt:', err);
    return null;
  }
};

/**
 * Fetch Buyer's Purchase History
 */
export const fetchBuyerPurchases = async (buyerEmail) => {
  if (!buyerEmail) return [];
  try {
    const q = query(
      collection(db, 'Receipts'),
      where('BuyerEmail', '==', buyerEmail)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error('Fetch buyer purchases error:', err);
    return [];
  }
};

/**
 * Fetch Seller's Sales History
 */
export const fetchSellerSales = async (sellerEmail) => {
  if (!sellerEmail) return [];
  try {
    const q = query(
      collection(db, 'Receipts'),
      where('SellerEmail', '==', sellerEmail)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error('Fetch seller sales error:', err);
    return [];
  }
};
