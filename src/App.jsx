import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

// Layout & Context
import { AppProvider, useAppContext } from './context/AppContext';
import BottomNav from './components/BottomNav';
import SplashScreen from './components/SplashScreen';
import ChatToast from './components/ChatToast';

// Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import PostItem from './pages/PostItem';
import UserListings from './pages/UserListings';
import MyListings from './pages/MyListings';
import Settings from './pages/Settings';
import ChatList from './pages/ChatList';
import Profile from './pages/Profile';
import ItemDetails from './pages/ItemDetails';
import ChatWindow from './pages/ChatWindow';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import About from './pages/About';
import Wishlist from './pages/Wishlist';
import SellerProfile from './pages/SellerProfile';
import SellerAnalytics from './pages/SellerAnalytics';
import MyPurchases from './pages/MyPurchases';
import SalesHistory from './pages/SalesHistory';
import PWAPrompt from './components/PWAPrompt';
import ProtectedRoute from './components/ProtectedRoute';

function MainApp() {
  const [showSplash, setShowSplash] = useState(true);
  const { chatToast, setChatToast } = useAppContext();

  return (
    <>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      <Router>
        <PWAPrompt />
        <ChatToast toast={chatToast} onClose={() => setChatToast(null)} />
        <div className="app-container">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/about" element={<About />} />

            {/* Protected routes */}
            <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/post-item" element={<ProtectedRoute><PostItem /></ProtectedRoute>} />
            <Route path="/post" element={<ProtectedRoute><PostItem /></ProtectedRoute>} />
            <Route path="/my-listings" element={<ProtectedRoute><MyListings /></ProtectedRoute>} />
            <Route path="/listings" element={<ProtectedRoute><UserListings /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/chats" element={<ProtectedRoute><ChatList /></ProtectedRoute>} />
            <Route path="/chat/:chatId" element={<ProtectedRoute><ChatWindow /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/item/:itemId" element={<ProtectedRoute><ItemDetails /></ProtectedRoute>} />
            <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
            <Route path="/seller/:sellerEmail" element={<ProtectedRoute><SellerProfile /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><SellerAnalytics /></ProtectedRoute>} />
            <Route path="/purchases" element={<ProtectedRoute><MyPurchases /></ProtectedRoute>} />
            <Route path="/sales-history" element={<ProtectedRoute><SalesHistory /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
          <BottomNav />
        </div>
      </Router>
    </>
  );
}

function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}

export default App;
