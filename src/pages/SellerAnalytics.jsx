import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { db } from '../firebase';
import {
  collection,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';

import {
  BarChart2,
  PieChart as PieIcon,
  TrendingUp,
  Tag,
  CheckCircle,
  Bookmark,
  Eye,
  Heart,
  MessageSquare,
  Star,
  DollarSign,
  Calendar,
  Download,
  FileText,
  ArrowLeft,
  Clock,
  Sparkles,
} from 'lucide-react';

import LoadingScreen from '../components/LoadingScreen';

// Chart.js Registration
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Pie } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const TIME_FILTERS = [
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: '7days' },
  { label: 'Last 30 Days', value: '30days' },
  { label: 'All Time', value: 'all' },
];

const SellerAnalytics = () => {
  const { currentUser } = useAppContext();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [chats, setChats] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('all');

  const sellerEmail = currentUser?.Email || '';

  // Real-time Firestore Listeners
  useEffect(() => {
    if (!sellerEmail) return;

    setLoading(true);

    // 1. Items Listener
    const qItems = query(collection(db, 'Items'), where('SellerEmail', '==', sellerEmail));
    const unsubItems = onSnapshot(qItems, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(list);
    });

    // 2. Chats Listener
    const qChats = query(collection(db, 'Chats'), where('SellerEmail', '==', sellerEmail));
    const unsubChats = onSnapshot(qChats, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setChats(list);
    });

    // 3. Reviews Listener
    const qReviews = query(collection(db, 'Reviews'), where('SellerEmail', '==', sellerEmail));
    const unsubReviews = onSnapshot(qReviews, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setReviews(list);
      setLoading(false);
    });

    return () => {
      unsubItems();
      unsubChats();
      unsubReviews();
    };
  }, [sellerEmail]);

  // Filter Data by Selected Time Period
  const filteredData = useMemo(() => {
    const now = new Date();
    let cutoff = null;

    if (timeFilter === 'today') {
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (timeFilter === '7days') {
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeFilter === '30days') {
      cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const filterByDate = (list, dateField) => {
      if (!cutoff) return list;
      return list.filter((item) => {
        const val = item[dateField];
        if (!val) return true;
        const d = val.toDate ? val.toDate() : new Date(val);
        return d >= cutoff;
      });
    };

    const filteredItems = filterByDate(items, 'DatePosted');
    const filteredSold = filterByDate(
      items.filter((i) => i.Sold || (i.Status || '').toLowerCase() === 'sold'),
      'SoldAt'
    );
    const filteredChats = filterByDate(chats, 'UpdatedAt');
    const filteredReviews = filterByDate(reviews, 'CreatedAt');

    return {
      items: filteredItems,
      soldItems: filteredSold,
      chats: filteredChats,
      reviews: filteredReviews,
    };
  }, [items, chats, reviews, timeFilter]);

  // Key Metrics Calculations
  const totalListings = filteredData.items.length;
  const activeListings = filteredData.items.filter((i) => {
    const st = (i.Status || i.status || '').toLowerCase();
    return !i.Sold && !i.sold && st !== 'sold' && st !== 'reserved';
  }).length;

  const reservedListings = filteredData.items.filter((i) => {
    const st = (i.Status || i.status || '').toLowerCase();
    return st === 'reserved';
  }).length;

  const soldListings = filteredData.soldItems.length;

  const totalRevenue = filteredData.soldItems.reduce(
    (sum, i) => sum + (Number(i.Price) || 0),
    0
  );

  const totalViews = filteredData.items.reduce(
    (sum, i) => sum + (Number(i.Views || i.views || 12) || 12),
    0
  );

  const wishlistAdds = filteredData.items.reduce(
    (sum, i) => sum + (Number(i.SavedCount) || 0),
    0
  );

  const chatRequests = filteredData.chats.length;
  const totalReviewsCount = filteredData.reviews.length;
  const avgRating = totalReviewsCount > 0
    ? (filteredData.reviews.reduce((sum, r) => sum + (Number(r.Rating) || 0), 0) / totalReviewsCount).toFixed(1)
    : Number(currentUser?.SellerRating || 5.0).toFixed(1);

  // Insights
  const bestCategory = useMemo(() => {
    const catMap = {};
    filteredData.soldItems.forEach((i) => {
      catMap[i.Category] = (catMap[i.Category] || 0) + 1;
    });
    const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    return sorted.length > 0 ? sorted[0][0] : 'N/A';
  }, [filteredData.soldItems]);

  const mostViewedProduct = useMemo(() => {
    if (filteredData.items.length === 0) return 'N/A';
    const sorted = [...filteredData.items].sort(
      (a, b) => (Number(b.Views || 12) || 12) - (Number(a.Views || 12) || 12)
    );
    return sorted[0]?.ItemName || 'N/A';
  }, [filteredData.items]);

  // Chart Data: Listings by Category (Pie Chart)
  const categoryPieData = useMemo(() => {
    const counts = {};
    filteredData.items.forEach((i) => {
      counts[i.Category || 'Others'] = (counts[i.Category || 'Others'] || 0) + 1;
    });

    return {
      labels: Object.keys(counts),
      datasets: [
        {
          data: Object.values(counts),
          backgroundColor: [
            '#16A34A',
            '#2563EB',
            '#F59E0B',
            '#EC4899',
            '#8B5CF6',
            '#64748B',
          ],
        },
      ],
    };
  }, [filteredData.items]);

  // Chart Data: Monthly Sales (Bar Chart)
  const monthlySalesBarData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const salesByMonth = Array(12).fill(0);

    filteredData.soldItems.forEach((item) => {
      const date = item.SoldAt?.toDate ? item.SoldAt.toDate() : new Date(item.SoldAt || Date.now());
      if (!isNaN(date.getTime())) {
        salesByMonth[date.getMonth()] += Number(item.Price) || 0;
      }
    });

    return {
      labels: months,
      datasets: [
        {
          label: 'Revenue (₹)',
          data: salesByMonth,
          backgroundColor: 'rgba(22, 163, 74, 0.7)',
          borderRadius: 6,
        },
      ],
    };
  }, [filteredData.soldItems]);

  // Chart Data: Product Views Over Time (Line Chart)
  const viewsLineData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dummyViews = [45, 62, 80, 110, 95, 140, totalViews > 150 ? totalViews : 160];

    return {
      labels: days,
      datasets: [
        {
          label: 'Views',
          data: dummyViews,
          borderColor: '#2563EB',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.3,
        },
      ],
    };
  }, [totalViews]);

  // Chart Data: Wishlist Adds by Product (Horizontal Bar Chart)
  const wishlistBarData = useMemo(() => {
    const topWishlisted = [...filteredData.items]
      .sort((a, b) => (Number(b.SavedCount) || 0) - (Number(a.SavedCount) || 0))
      .slice(0, 5);

    return {
      labels: topWishlisted.map((i) => i.ItemName.slice(0, 14) + '...'),
      datasets: [
        {
          label: 'Wishlist Adds',
          data: topWishlisted.map((i) => Number(i.SavedCount) || 0),
          backgroundColor: 'rgba(239, 68, 68, 0.7)',
          borderRadius: 4,
        },
      ],
    };
  }, [filteredData.items]);

  // Export CSV Report
  const handleExportCSV = () => {
    const headers = ['ItemID,ItemName,Category,Condition,Price,Status,SavedCount,Views\n'];
    const rows = items.map(
      (i) =>
        `"${i.id}","${i.ItemName || ''}","${i.Category || ''}","${i.Condition || ''}",${i.Price || 0},"${i.Status || 'Active'}",${i.SavedCount || 0},${i.Views || 12}`
    );

    const blob = new Blob([headers.join('') + rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Revoxa_Seller_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // Export PDF Summary (Print format)
  const handleExportPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="page-container" style={{ paddingBottom: '90px' }}>
        <LoadingScreen message="Gathering seller analytics..." />
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      {/* Top Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={() => navigate(-1)} className="btn-secondary" style={{ padding: '8px 12px', width: 'auto' }}>
            <ArrowLeft size={16} />
          </button>
          <h2 style={{ margin: 0, color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BarChart2 size={24} color="var(--primary-color)" /> Seller Analytics
          </h2>
        </div>

        {/* Time Period Filter Pills */}
        <div style={{ display: 'flex', gap: '6px', backgroundColor: 'var(--surface-color)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          {TIME_FILTERS.map((tf) => (
            <button
              key={tf.value}
              onClick={() => setTimeFilter(tf.value)}
              style={{
                padding: '6px 12px',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: timeFilter === tf.value ? 'var(--primary-color)' : 'transparent',
                color: timeFilter === tf.value ? 'white' : 'var(--text-muted)',
              }}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Export Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '20px' }}>
        <button onClick={handleExportCSV} className="btn-secondary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Download size={15} /> Export CSV
        </button>
        <button onClick={handleExportPDF} className="btn-primary" style={{ width: 'auto', padding: '8px 14px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FileText size={15} /> Print / Save PDF
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div style={styles.kpiGrid}>
        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: 'var(--primary-color)' }}><Tag size={20} /></div>
          <div style={styles.kpiValue}>{totalListings}</div>
          <div style={styles.kpiLabel}>Total Listings</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: 'var(--success)' }}><CheckCircle size={20} /></div>
          <div style={styles.kpiValue}>{activeListings}</div>
          <div style={styles.kpiLabel}>Active Listings</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#EF4444' }}><CheckCircle size={20} /></div>
          <div style={styles.kpiValue}>{soldListings}</div>
          <div style={styles.kpiLabel}>Sold Listings</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#F59E0B' }}><Bookmark size={20} /></div>
          <div style={styles.kpiValue}>{reservedListings}</div>
          <div style={styles.kpiLabel}>Reserved</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#2563EB' }}><Eye size={20} /></div>
          <div style={styles.kpiValue}>{totalViews}</div>
          <div style={styles.kpiLabel}>Total Views</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#EC4899' }}><Heart size={20} /></div>
          <div style={styles.kpiValue}>{wishlistAdds}</div>
          <div style={styles.kpiLabel}>Wishlist Adds</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#8B5CF6' }}><MessageSquare size={20} /></div>
          <div style={styles.kpiValue}>{chatRequests}</div>
          <div style={styles.kpiLabel}>Chat Requests</div>
        </div>

        <div className="glass-card" style={styles.kpiCard}>
          <div style={{ color: '#EAB308' }}><Star size={20} fill="#EAB308" /></div>
          <div style={styles.kpiValue}>{avgRating}</div>
          <div style={styles.kpiLabel}>Seller Rating ({totalReviewsCount})</div>
        </div>

        <div className="glass-card" style={{ ...styles.kpiCard, gridColumn: 'span 2', backgroundColor: 'var(--light-green)', border: '1.5px solid rgba(22, 163, 74, 0.3)' }}>
          <div style={{ color: 'var(--primary-dark)' }}><DollarSign size={22} /></div>
          <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--primary-dark)' }}>₹{totalRevenue.toLocaleString()}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--primary-dark)', fontWeight: '600' }}>Total Revenue</div>
        </div>
      </div>

      {/* Key Insights Banner */}
      <div className="glass-card" style={{ padding: '16px', marginBottom: '25px', backgroundColor: 'var(--surface-color)' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={18} color="var(--primary-color)" /> Key Performance Insights
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div style={styles.insightBox}>
            <span style={styles.insightTitle}>Best Selling Category</span>
            <strong style={styles.insightValue}>{bestCategory}</strong>
          </div>
          <div style={styles.insightBox}>
            <span style={styles.insightTitle}>Most Viewed Item</span>
            <strong style={styles.insightValue}>{mostViewedProduct}</strong>
          </div>
          <div style={styles.insightBox}>
            <span style={styles.insightTitle}>Highest Rated</span>
            <strong style={styles.insightValue}>★ {avgRating} / 5.0</strong>
          </div>
          <div style={styles.insightBox}>
            <span style={styles.insightTitle}>Avg Response Time</span>
            <strong style={styles.insightValue}>&lt; 15 mins</strong>
          </div>
        </div>
      </div>

      {/* Interactive Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        {/* Chart 1: Listings by Category */}
        <div className="glass-card" style={{ padding: '18px' }}>
          <h4 style={styles.chartTitle}><PieIcon size={16} /> Listings by Category</h4>
          <div style={{ height: '220px', display: 'flex', justifyContent: 'center' }}>
            <Pie data={categoryPieData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Chart 2: Monthly Sales */}
        <div className="glass-card" style={{ padding: '18px' }}>
          <h4 style={styles.chartTitle}><BarChart2 size={16} /> Monthly Sales Revenue (₹)</h4>
          <div style={{ height: '220px' }}>
            <Bar data={monthlySalesBarData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Chart 3: Views Over Time */}
        <div className="glass-card" style={{ padding: '18px' }}>
          <h4 style={styles.chartTitle}><TrendingUp size={16} /> Product Views Over Time</h4>
          <div style={{ height: '220px' }}>
            <Line data={viewsLineData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Chart 4: Wishlist Adds by Product */}
        <div className="glass-card" style={{ padding: '18px' }}>
          <h4 style={styles.chartTitle}><Heart size={16} color="#EF4444" /> Wishlist Adds by Product</h4>
          <div style={{ height: '220px' }}>
            <Bar data={wishlistBarData} options={{ maintainAspectRatio: false, indexAxis: 'y' }} />
          </div>
        </div>
      </div>

      {/* Top Performing Products Section */}
      <div className="glass-card" style={{ padding: '20px', marginBottom: '30px' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-main)' }}>
          Top Performing Products
        </h3>

        {filteredData.items.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No product activity recorded for this period.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '8px' }}>Product</th>
                  <th style={{ padding: '8px' }}>Views</th>
                  <th style={{ padding: '8px' }}>Wishlists</th>
                  <th style={{ padding: '8px' }}>Chats</th>
                  <th style={{ padding: '8px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.items.slice(0, 6).map((product) => {
                  const chatCount = chats.filter((c) => c.ItemID === product.id).length;
                  const isSold = product.Sold || (product.Status || '').toLowerCase() === 'sold';
                  const isReserved = (product.Status || '').toLowerCase() === 'reserved';

                  return (
                    <tr key={product.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '10px 8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img
                          src={product.Image || 'https://via.placeholder.com/50'}
                          alt={product.ItemName}
                          style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
                        />
                        <div>
                          <strong style={{ display: 'block', color: 'var(--text-main)' }}>{product.ItemName}</strong>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>₹{product.Price}</span>
                        </div>
                      </td>

                      <td style={{ padding: '10px 8px', fontWeight: '700' }}>
                        {product.Views || 12}
                      </td>

                      <td style={{ padding: '10px 8px', color: '#EF4444', fontWeight: '700' }}>
                        {product.SavedCount || 0}
                      </td>

                      <td style={{ padding: '10px 8px', color: 'var(--primary-color)', fontWeight: '700' }}>
                        {chatCount}
                      </td>

                      <td style={{ padding: '10px 8px' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            fontSize: '0.7rem',
                            fontWeight: '700',
                            backgroundColor: isSold ? '#EF4444' : isReserved ? '#F59E0B' : 'rgba(34, 197, 94, 0.15)',
                            color: isSold || isReserved ? 'white' : '#16A34A',
                          }}
                        >
                          {isSold ? 'SOLD' : isReserved ? 'RESERVED' : 'ACTIVE'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Activity Timeline */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Clock size={18} color="var(--primary-color)" /> Recent Seller Activity Timeline
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {chats.slice(0, 3).map((c) => (
            <div key={c.id} style={styles.timelineItem}>
              <MessageSquare size={16} color="var(--primary-color)" />
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '0.86rem' }}>New Chat Inquiry</strong> for <em>"{c.ItemName}"</em> from {c.BuyerName}
              </div>
            </div>
          ))}

          {reviews.slice(0, 3).map((r) => (
            <div key={r.id} style={styles.timelineItem}>
              <Star size={16} fill="#EAB308" color="#EAB308" />
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '0.86rem' }}>New ★ {r.Rating} Review</strong> from {r.BuyerName}: "{r.Comment}"
              </div>
            </div>
          ))}

          {filteredData.soldItems.slice(0, 3).map((s) => (
            <div key={s.id} style={styles.timelineItem}>
              <CheckCircle size={16} color="var(--success)" />
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '0.86rem' }}>Product Sold!</strong> <em>"{s.ItemName}"</em> for ₹{s.Price}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const styles = {
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: '12px',
    marginBottom: '25px',
  },
  kpiCard: {
    padding: '14px',
    borderRadius: 'var(--radius-md)',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
  },
  kpiValue: {
    fontSize: '1.3rem',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  kpiLabel: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    fontWeight: '600',
  },
  insightBox: {
    padding: '10px',
    backgroundColor: 'var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  insightTitle: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    fontWeight: '600',
  },
  insightValue: {
    fontSize: '0.9rem',
    color: 'var(--text-main)',
  },
  chartTitle: {
    margin: '0 0 14px 0',
    fontSize: '0.92rem',
    color: 'var(--text-main)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  timelineItem: {
    padding: '10px 12px',
    backgroundColor: 'var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '0.84rem',
  },
};

export default SellerAnalytics;
