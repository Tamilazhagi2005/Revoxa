import React from 'react';
import { useNavigate } from 'react-router-dom';
import logoFull from '../assets/logo-full.png';
import { ArrowLeft, Leaf, Recycle, HeartHandshake, ShieldCheck } from 'lucide-react';
import Footer from '../components/Footer';

const About = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <button
        onClick={() => navigate(-1)}
        className="btn-secondary"
        style={{
          width: 'auto',
          padding: '8px 16px',
          marginBottom: '20px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div
        className="glass-card"
        style={{
          padding: '30px 24px',
          textAlign: 'center',
          marginBottom: '20px',
          backgroundColor: 'var(--surface-color)',
        }}
      >
        <img
          src={logoFull}
          alt="Revoxa Full Logo"
          style={{
            height: '80px',
            width: 'auto',
            objectFit: 'contain',
            marginBottom: '15px',
          }}
        />

        <div
          style={{
            fontSize: '0.9rem',
            fontWeight: '700',
            color: 'var(--primary-color)',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            marginBottom: '20px',
          }}
        >
          Reuse • Reduce • Reimagine
        </div>

        <div
          style={{
            padding: '20px',
            backgroundColor: 'var(--light-green)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(22, 163, 74, 0.2)',
            marginBottom: '20px',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Leaf size={22} color="var(--primary-dark)" />
            <h3 style={{ margin: 0, color: 'var(--primary-dark)', fontSize: '1.2rem' }}>
              Mission
            </h3>
          </div>
          <p
            style={{
              margin: 0,
              color: 'var(--primary-dark)',
              lineHeight: '1.6',
              fontSize: '0.98rem',
              fontWeight: '500',
            }}
          >
            Revoxa is a sustainable campus marketplace that empowers students to buy, sell, and reuse products, reducing waste and promoting an eco-friendly community.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '14px', textAlign: 'left' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <Recycle size={24} color="var(--primary-color)" style={{ marginTop: '2px' }} />
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Zero Waste Campus</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Keep textbooks, electronics, and hostel supplies in active circulation to reduce environmental impact.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <ShieldCheck size={24} color="var(--primary-color)" style={{ marginTop: '2px' }} />
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Verified College Email</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Exclusive peer-to-peer network protected by official college email authentication.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <HeartHandshake size={24} color="var(--primary-color)" style={{ marginTop: '2px' }} />
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Affordable Student Lifecycle</h4>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Save money while passing along essential supplies to fellow students.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default About;
