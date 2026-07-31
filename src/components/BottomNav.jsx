import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, PlusSquare, List, MessageSquare, User } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

const BottomNav = () => {
  const location = useLocation();
  const { totalUnreadCount = 0 } = useAppContext();
  const hideNavOnPages = ['/login', '/signup', '/chat/'];

  if (hideNavOnPages.some((path) => location.pathname.includes(path))) {
    return null;
  }

  return (
    <nav style={styles.navContainer} className="glass-card">
      <NavItem to="/home" icon={<Home size={24} />} label="Home" />
      <NavItem to="/post-item" icon={<PlusSquare size={24} />} label="Post" />
      <NavItem to="/my-listings" icon={<List size={24} />} label="Listings" />
      <NavItem
        to="/chats"
        icon={<MessageSquare size={24} />}
        label="Chats"
        badge={totalUnreadCount}
      />
      <NavItem to="/profile" icon={<User size={24} />} label="Profile" />
    </nav>
  );
};

const NavItem = ({ to, icon, label, badge }) => {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        ...styles.navItem,
        color: isActive ? 'var(--primary-color)' : 'var(--text-muted)',
      })}
    >
      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        {icon}
        {Boolean(badge && badge > 0) && (
          <span
            style={{
              position: 'absolute',
              top: '-5px',
              right: '-8px',
              backgroundColor: '#EF4444',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: '800',
              borderRadius: '9999px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 5px rgba(239, 68, 68, 0.4)',
              border: '2px solid var(--surface-color)',
              lineHeight: 1,
            }}
          >
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span style={styles.label}>{label}</span>
    </NavLink>
  );
};

const styles = {
  navContainer: {
    position: 'fixed',
    bottom: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: '600px',
    height: '70px',
    display: 'flex',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopLeftRadius: '20px',
    borderTopRightRadius: '20px',
    zIndex: 1000,
  },
  navItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    padding: '8px 12px',
    textDecoration: 'none',
    transition: 'color 0.2s',
  },
  label: {
    fontSize: '0.75rem',
    fontWeight: '500',
  },
};

export default BottomNav;
