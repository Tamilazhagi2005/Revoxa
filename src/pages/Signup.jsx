import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { auth, db, isFirebaseConfigured, getActionCodeSettings } from '../firebase';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import Toast from '../components/Toast';
import { getAuthErrorMessage, normalizeEmail } from '../utils/authHelpers';
import logoHorizontal from '../assets/logo-horizontal.png';

const DEPARTMENTS = [
  'Artificial Intelligence and Data Science (ADS)',
  'Computer Science and Engineering (CSE)',
  'Information Technology (IT)',
  'Electronics and Communication Engineering (ECE)',
  'Electrical and Electronics Engineering (EEE)',
  'Mechanical Engineering (MECH)',
  'Civil Engineering (CIVIL)',
  'Fashion Technology (FT)',
  'Textile Technology (TT)',
];

const GENDERS = ['Male', 'Female'];
const HOSTEL_TYPES = ['Boys Hostel', 'Girls Hostel'];
const GIRLS_HOSTEL_BLOCKS = [
  'Meenakshi Block',
  'Visalakshi Block',
  'Sita A Block',
  'Sita B Block',
  'Sita C Block',
];

const Signup = () => {
  const navigate = useNavigate();
  const { setCurrentUser } = useAppContext();

  const [formData, setFormData] = useState({
    name: '',
    registerNumber: '',
    email: '',
    department: '',
    graduatingYear: '',
    gender: '',
    livingType: '',
    hostelType: '',
    hostelName: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };

      if (name === 'livingType') {
        if (value === 'Day Scholar') {
          next.hostelType = '';
          next.hostelName = '';
        } else if (value === 'Hosteller') {
          next.hostelType = '';
          next.hostelName = '';
        }
      }

      if (name === 'hostelType') {
        if (value === 'Boys Hostel') {
          next.hostelName = 'Boys Hostel';
        } else {
          next.hostelName = '';
        }
      }

      return next;
    });
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Full Name is required.';
    if (!formData.registerNumber.trim()) newErrors.registerNumber = 'Register number is required.';
    if (!formData.email.trim()) newErrors.email = 'College Email is required.';
    if (!formData.department) newErrors.department = 'Department is required.';
    if (!formData.graduatingYear.trim()) newErrors.graduatingYear = 'Graduation year is required.';
    if (!formData.gender) newErrors.gender = 'Gender is required.';
    if (!formData.livingType) newErrors.livingType = 'Living type is required.';
    if (formData.livingType === 'Hosteller' && !formData.hostelType) {
      newErrors.hostelType = 'Hostel type is required for hostellers.';
    }
    if (formData.livingType === 'Hosteller' && formData.hostelType === 'Girls Hostel' && !formData.hostelName) {
      newErrors.hostelName = 'Select girls hostel block.';
    }
    if (!formData.password) newErrors.password = 'Password is required.';
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Confirm password is required.';
    if (formData.password && formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters.';
    if (formData.password && formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setToast({ type: '', message: '' });
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    if (!isFirebaseConfigured) {
      setFormError('Firebase is not configured. Check your environment variables.');
      return;
    }

    const email = normalizeEmail(formData.email);

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrors({ email: 'Please enter a valid email address.' });
      return;
    }

    const isCollegeEmail = email.endsWith('@sonatech.ac.in');

    setLoading(true);

    try {
      // 1. Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, formData.password);
      const user = userCredential.user;
      const userUid = user.uid;

      // 2. Prepare user object
      const newUser = {
        UserID: userUid,
        Name: formData.name.trim(),
        RegisterNumber: formData.registerNumber.trim(),
        Department: formData.department,
        GraduatingYear: formData.graduatingYear,
        Gender: formData.gender,
        LivingType: formData.livingType,
        HostelType: formData.livingType === 'Hosteller' ? formData.hostelType : '',
        HostelName: formData.livingType === 'Hosteller' ? formData.hostelName : '',
        HostellerOrDayScholar: formData.livingType,
        HostelBlock: formData.livingType === 'Hosteller' ? formData.hostelName : '',
        Email: email,
        SellerRating: 5.0,
        VerifiedCollegeEmail: user.emailVerified || false,
        VerifiedBadge: isCollegeEmail,
        ItemsReused: 0,
        PointsEarned: 0,
        ItemsSold: 0,
        CreatedAt: new Date().toISOString(),
      };

      // 3. Save to Firestore FIRST before email verification attempt
      await setDoc(doc(db, 'Users', userUid), newUser);
      setCurrentUser(newUser);

      // 4. Try sending verification email without throwing on failure
      try {
        const dynamicSettings = getActionCodeSettings();
        await sendEmailVerification(user, dynamicSettings);
      } catch (vErr) {
        console.warn('Verification send with dynamic settings failed, retrying default:', vErr);
        try {
          await sendEmailVerification(user);
        } catch (vErr2) {
          console.warn('Default verification send failed:', vErr2);
        }
      }

      setToast({ type: 'success', message: 'Account created successfully!' });
      navigate('/verify-email');
    } catch (error) {
      console.error('Signup error:', error);
      const message = getAuthErrorMessage(error);
      if (error.code === 'auth/email-already-in-use') {
        setErrors({ email: message });
      } else if (error.code === 'auth/invalid-email') {
        setErrors({ email: message });
      } else if (error.code === 'auth/weak-password') {
        setErrors({ password: message });
      } else {
        setFormError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container flex-row-center" style={{ minHeight: '100vh', paddingBottom: '20px' }}>
      <div className="glass-card" style={{ padding: '30px', width: '100%', maxWidth: '520px' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
            <img
              src={logoHorizontal}
              alt="Revoxa Logo"
              style={{ height: '70px', width: 'auto', objectFit: 'contain' }}
            />
          </div>
          <h2 style={{ textAlign: 'center', margin: '0 0 4px 0', fontSize: '1.4rem' }}>Join Revoxa</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
            Buy • Sell • Reuse sustainably.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <label style={styles.label}>
            Name
            <input name="name" value={formData.name} onChange={handleChange} className="input-field" />
            {errors.name && <div className="error-text">{errors.name}</div>}
          </label>

          <label style={styles.label}>
            Register Number
            <input name="registerNumber" value={formData.registerNumber} onChange={handleChange} className="input-field" />
            {errors.registerNumber && <div className="error-text">{errors.registerNumber}</div>}
          </label>

          <label style={styles.label}>
            Email
            <input type="email" name="email" value={formData.email} onChange={handleChange} className="input-field" />
            {errors.email && <div className="error-text">{errors.email}</div>}
          </label>

          <label style={styles.label}>
            Department
            <select name="department" value={formData.department} onChange={handleChange} className="input-field">
              <option value="">Select department</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            {errors.department && <div className="error-text">{errors.department}</div>}
          </label>

          <label style={styles.label}>
            Graduating Year
            <input type="number" name="graduatingYear" value={formData.graduatingYear} onChange={handleChange} className="input-field" />
            {errors.graduatingYear && <div className="error-text">{errors.graduatingYear}</div>}
          </label>

          <label style={styles.label}>
            Gender
            <select name="gender" value={formData.gender} onChange={handleChange} className="input-field">
              <option value="">Select gender</option>
              {GENDERS.map((gender) => (
                <option key={gender} value={gender}>{gender}</option>
              ))}
            </select>
            {errors.gender && <div className="error-text">{errors.gender}</div>}
          </label>

          <label style={styles.label}>
            Living Status
            <select name="livingType" value={formData.livingType} onChange={handleChange} className="input-field">
              <option value="">Select living status</option>
              <option value="Day Scholar">Day Scholar</option>
              <option value="Hosteller">Hosteller</option>
            </select>
            {errors.livingType && <div className="error-text">{errors.livingType}</div>}
          </label>

          {formData.livingType === 'Hosteller' && (
            <label style={styles.label}>
              Hostel Type
              <select name="hostelType" value={formData.hostelType} onChange={handleChange} className="input-field">
                <option value="">Select hostel type</option>
                {HOSTEL_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {errors.hostelType && <div className="error-text">{errors.hostelType}</div>}
            </label>
          )}

          {formData.livingType === 'Hosteller' && formData.hostelType === 'Girls Hostel' && (
            <label style={styles.label}>
              Girls Hostel Block
              <select name="hostelName" value={formData.hostelName} onChange={handleChange} className="input-field">
                <option value="">Select girls hostel block</option>
                {GIRLS_HOSTEL_BLOCKS.map((block) => (
                  <option key={block} value={block}>{block}</option>
                ))}
              </select>
              {errors.hostelName && <div className="error-text">{errors.hostelName}</div>}
            </label>
          )}

          <label style={styles.label}>
            Password
            <input type="password" name="password" value={formData.password} onChange={handleChange} className="input-field" />
            {errors.password && <div className="error-text">{errors.password}</div>}
          </label>

          <label style={styles.label}>
            Confirm Password
            <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className="input-field" />
            {errors.confirmPassword && <div className="error-text">{errors.confirmPassword}</div>}
          </label>

          {formError && <div className="error-text" style={{ textAlign: 'center' }}>{formError}</div>}

          <button type="submit" className="btn-primary" style={{ marginTop: '10px' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Already have an account? </span>
          <Link to="/login" style={{ fontWeight: '600' }}>Login</Link>
        </div>
      </div>

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />
    </div>
  );
};

const styles = {
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
};

export default Signup;
