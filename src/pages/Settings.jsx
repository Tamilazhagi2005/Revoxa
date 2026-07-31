import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { auth, db } from '../firebase';
import { updateDoc, doc } from 'firebase/firestore';
import { signOut, updatePassword, deleteUser } from 'firebase/auth';

const Settings = () => {
  const { currentUser, setCurrentUser, theme, setTheme, muteSound, setMuteSound } = useAppContext();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ Name: '', Department: '', GraduatingYear: '' });
  const [prefs, setPrefs] = useState({ chatNotifications: true, soldNotifications: true });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      setForm({
        Name: currentUser.Name || '',
        Department: currentUser.Department || '',
        GraduatingYear: currentUser.GraduatingYear || '',
      });
    }
  }, [currentUser]);

  const handleSaveProfile = async () => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'Users', currentUser.UserID), {
        Name: form.Name,
        Department: form.Department,
        GraduatingYear: form.GraduatingYear,
      });
      setCurrentUser((prev) => ({
        ...(prev || {}),
        Name: form.Name,
        Department: form.Department,
        GraduatingYear: form.GraduatingYear,
      }));
      setEditing(false);
      setMessage('Profile updated successfully');
    } catch (err) {
      console.error(err);
      setMessage('Failed to update profile');
    }
  };

  const handleChangePassword = async () => {
    const newPass = prompt('Enter new password (min 6 chars):');
    if (!newPass) return;
    try {
      if (!auth.currentUser) throw new Error('Not authenticated');
      await updatePassword(auth.currentUser, newPass);
      setMessage('Password updated successfully');
    } catch (err) {
      console.error(err);
      setMessage('Failed to change password. You may need to re-login and try again.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('Sign out failed', err);
    }
    setCurrentUser(null);
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This action is permanent and cannot be undone.')) return;
    try {
      if (!auth.currentUser) throw new Error('Not authenticated');
      try {
        await updateDoc(doc(db, 'Users', currentUser.UserID), { DeletedAt: new Date().toISOString() });
      } catch (err) {
        console.warn('Failed to mark user deleted in Firestore', err);
      }

      await deleteUser(auth.currentUser);
      setCurrentUser(null);
      navigate('/signup');
    } catch (err) {
      console.error('Delete account failed', err);
      setMessage('Failed to delete account. You may need to re-login and try again.');
    }
  };

  const togglePref = async (key) => {
    const next = !prefs[key];
    setPrefs((p) => ({ ...p, [key]: next }));
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'Users', currentUser.UserID), { [`Prefs.${key}`]: next });
    } catch (err) {
      console.warn('Failed to save preference', err);
    }
  };

  if (!currentUser) {
    return (
      <div className="page-container flex-row-center" style={{ flexDirection: 'column', gap: '15px', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Please login to view settings.</p>
        <button onClick={() => navigate('/login')} className="btn-primary" style={{ width: '200px' }}>
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <h2 style={{ marginBottom: '16px' }}>Account Settings</h2>

      <section className="glass-card" style={{ padding: '20px', marginTop: '14px' }}>
        <h3 style={{ marginBottom: '12px' }}>Account Info</h3>
        <p style={{ margin: '6px 0', color: 'var(--text-main)' }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Name:</strong> {currentUser?.Name || ''}
        </p>
        <p style={{ margin: '6px 0', color: 'var(--text-main)' }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Email:</strong> {currentUser?.Email || ''}
        </p>
        <p style={{ margin: '6px 0', color: 'var(--text-main)' }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Department:</strong> {currentUser?.Department || ''}
        </p>
        <p style={{ margin: '6px 0', color: 'var(--text-main)' }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Graduating Year:</strong> {currentUser?.GraduatingYear || ''}
        </p>
        <p style={{ margin: '6px 0', color: 'var(--text-main)' }}>
          <strong style={{ color: 'var(--text-secondary)' }}>Verified College Email:</strong> {currentUser?.VerifiedCollegeEmail ? 'Yes' : 'No'}
        </p>
      </section>

      <section className="glass-card" style={{ padding: '20px', marginTop: '14px' }}>
        <h3 style={{ marginBottom: '12px' }}>Edit Profile</h3>
        {editing ? (
          <div style={{ display: 'grid', gap: '10px' }}>
            <input className="input-field" placeholder="Name" value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} />
            <input className="input-field" placeholder="Department" value={form.Department} onChange={(e) => setForm({ ...form, Department: e.target.value })} />
            <input className="input-field" placeholder="Graduating Year" value={form.GraduatingYear} onChange={(e) => setForm({ ...form, GraduatingYear: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button className="btn-primary" onClick={handleSaveProfile} style={{ flex: 1 }}>Save</button>
              <button className="btn-secondary" onClick={() => setEditing(false)} style={{ flex: 1 }}>Cancel</button>
            </div>
          </div>
        ) : (
          <div>
            <button className="btn-primary" onClick={() => setEditing(true)} style={{ width: 'auto', padding: '10px 24px' }}>
              Edit Profile
            </button>
          </div>
        )}
      </section>

      <section className="glass-card" style={{ padding: '20px', marginTop: '14px' }}>
        <h3 style={{ marginBottom: '12px' }}>Appearance</h3>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            className={`theme-toggle-btn ${theme === 'light' ? 'selected' : ''}`}
            onClick={() => setTheme('light')}
            style={{ flex: 1, padding: '12px', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.2s' }}
          >
            Light Mode
          </button>
          <button
            className={`theme-toggle-btn ${theme === 'dark' ? 'selected' : ''}`}
            onClick={() => setTheme('dark')}
            style={{ flex: 1, padding: '12px', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.2s' }}
          >
            Dark Mode
          </button>
        </div>
        <p style={{ marginTop: '10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Current theme: <strong style={{ color: 'var(--text-main)', textTransform: 'capitalize' }}>{theme}</strong>
        </p>
      </section>

      <section className="glass-card" style={{ padding: '20px', marginTop: '14px' }}>
        <h3 style={{ marginBottom: '12px' }}>Security & Account</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button className="btn-secondary" onClick={handleChangePassword} style={{ textAlign: 'center' }}>
            Change Password
          </button>
          <button className="btn-secondary" onClick={handleLogout} style={{ textAlign: 'center' }}>
            Logout
          </button>
          <button className="btn-danger" onClick={handleDeleteAccount} style={{ textAlign: 'center' }}>
            Delete Account
          </button>
        </div>
        {message && <p style={{ color: 'var(--primary-color)', marginTop: '10px', fontSize: '0.88rem', fontWeight: '500' }}>{message}</p>}
      </section>

      <section className="glass-card" style={{ padding: '20px', marginTop: '14px' }}>
        <h3 style={{ marginBottom: '12px' }}>Notifications</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
          <input type="checkbox" checked={!muteSound} onChange={() => setMuteSound(!muteSound)} /> Play notification sound on new message
        </label>
        <div style={{ height: '8px' }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
          <input type="checkbox" checked={prefs.chatNotifications} onChange={() => togglePref('chatNotifications')} /> In-app popup notifications
        </label>
        <div style={{ height: '8px' }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
          <input type="checkbox" checked={prefs.soldNotifications} onChange={() => togglePref('soldNotifications')} /> Sold item notifications
        </label>
      </section>
    </div>
  );
};

export default Settings;
