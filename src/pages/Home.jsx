import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import ItemCard from '../components/ItemCard';
import EmptyState from '../components/EmptyState';
import Footer from '../components/Footer';
import { Search, TrendingUp, DollarSign, Recycle } from 'lucide-react';
import logoHorizontal from '../assets/logo-horizontal.png';
import logoFull from '../assets/logo-full.png';

const CATEGORIES = ['All', 'Books', 'Electronics', 'Hostel Items', 'Lab Equipment', 'Others'];

const Home = () => {
  const { items = [], stats = {} } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item?.ItemName?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      activeCategory === 'All' || item?.Category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  const freecycleItems = items.filter((item) => item?.FreecycleTag);
  const graduatingItems = items.filter((item) => item?.LeavingCampusSoonTag);

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      
      {/* Top Navbar Header */}
      <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/home" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
          <img
            src={logoHorizontal}
            alt="Revoxa Logo"
            style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
          />
        </Link>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>
          Sona College Marketplace
        </div>
      </div>

      {/* Hero Banner with Full Logo */}
      <div
        className="glass-card"
        style={{
          padding: '24px 20px',
          textAlign: 'center',
          marginBottom: '20px',
          background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.08) 0%, rgba(34, 197, 94, 0.12) 100%)',
          border: '1px solid rgba(22, 163, 74, 0.2)',
        }}
      >
        <img
          src={logoFull}
          alt="Revoxa Full Logo Banner"
          style={{ height: '70px', width: 'auto', objectFit: 'contain', marginBottom: '8px' }}
        />
        <div
          style={{
            fontSize: '0.8rem',
            fontWeight: '700',
            color: 'var(--primary-dark)',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          Reuse • Reduce • Reimagine
        </div>
      </div>

      {/* Stats Section */}
      <div className="glass-card" style={styles.statsContainer}>
        <div style={styles.statBox}>
          <Recycle size={20} color="var(--success)" />
          <div style={styles.statValue}>
            {stats?.ItemsReused || 0}+
          </div>
          <div style={styles.statLabel}>Items Reused</div>
        </div>

        <div style={styles.statBox}>
          <DollarSign size={20} color="var(--primary-color)" />
          <div style={styles.statValue}>
            ₹{(stats?.MoneySaved || 0).toLocaleString()}
          </div>
          <div style={styles.statLabel}>Money Saved</div>
        </div>

        <div style={styles.statBox}>
          <TrendingUp size={20} color="var(--warning)" />
          <div style={styles.statValue}>
            {stats?.WastePrevented || 0}kg
          </div>
          <div style={styles.statLabel}>Waste Prevented</div>
        </div>
      </div>

      {/* Search Input */}
      <div style={{ position: 'relative', marginBottom: '15px' }}>
        <input
          type="text"
          placeholder="Search items..."
          className="input-field"
          style={{ paddingLeft: '40px' }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Search
          size={20}
          color="var(--text-muted)"
          style={{
            position: 'absolute',
            left: '12px',
            top: '14px',
          }}
        />
      </div>

      {/* Categories Filter Pills */}
      <div style={styles.categoriesContainer}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            style={{
              ...styles.categoryChip,
              backgroundColor:
                activeCategory === cat
                  ? 'var(--primary-color)'
                  : 'var(--surface-color)',
              color: activeCategory === cat ? 'white' : 'var(--text-main)',
              border:
                activeCategory === cat
                  ? 'none'
                  : '1px solid var(--border-color)',
            }}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Listings Section */}
      {searchQuery === '' && activeCategory === 'All' ? (
        <>
          {freecycleItems.length > 0 && (
            <Section title="Freecycle (100% Free)" items={freecycleItems} />
          )}

          {graduatingItems.length > 0 && (
            <Section title="Graduating Soon Sale" items={graduatingItems} />
          )}

          {items.length === 0 ? (
            <EmptyState
              title="No listings found"
              subtitle="Be the first student to post an item in the marketplace."
            />
          ) : (
            <Section title="Recommended Items" items={items} />
          )}
        </>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="No listings found"
          subtitle={`No active listings found matching "${searchQuery || activeCategory}".`}
        />
      ) : (
        <Section title="Search Results" items={filteredItems} />
      )}

      {/* Footer */}
      <Footer />
    </div>
  );
};

const Section = ({ title, items }) => {
  if (!items || items.length === 0) return null;

  return (
    <div style={{ marginBottom: '25px' }}>
      <h3 style={{ marginBottom: '15px', fontSize: '1.1rem' }}>
        {title}
      </h3>

      <div style={styles.grid}>
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
};

const styles = {
  statsContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '15px',
    marginBottom: '20px',
    backgroundColor: 'var(--light-green)',
    color: 'var(--primary-dark)',
    border: '1px solid rgba(22, 163, 74, 0.2)',
  },

  statBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
  },

  statValue: {
    fontSize: '1.2rem',
    fontWeight: '800',
    margin: '4px 0',
  },

  statLabel: {
    fontSize: '0.7rem',
    opacity: 0.95,
  },

  categoriesContainer: {
    display: 'flex',
    gap: '10px',
    overflowX: 'auto',
    marginBottom: '20px',
    paddingBottom: '5px',
  },

  categoryChip: {
    padding: '8px 16px',
    borderRadius: '20px',
    whiteSpace: 'nowrap',
    fontSize: '0.85rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },

  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '15px',
  },
};

export default Home;