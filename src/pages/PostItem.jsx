import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Sparkles, DollarSign, RefreshCw, Check, AlertCircle, X, ShieldAlert, AlertTriangle, Camera, ScanText } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateAIDescription, suggestAIPrice, detectFakeListing } from '../services/geminiService';
import { scanProductImageWithOCR } from '../services/ocrService';
import CampusLocationPicker from '../components/CampusLocationPicker';
import Toast from '../components/Toast';

const CATEGORIES = ['Books', 'Electronics', 'Hostel Items', 'Lab Equipment', 'Others'];
const CONDITIONS = ['New', 'Good', 'Used'];
const BASIC_LOCATIONS = ['Library', 'Main Gate', 'Boys Hostel', 'Girls Hostel', 'Canteen', 'Sports Complex', 'Department Blocks'];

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

const PostItem = () => {
  const { currentUser, items = [] } = useAppContext();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    ItemName: '',
    Category: '',
    Condition: '',
    Brand: '',
    PurchaseYear: '',
    Price: '',
    Description: '',
    PickupLocation: '',
    DepartmentPickup: '',
    FreecycleTag: false,
    LeavingCampusSoonTag: false,
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzingFake, setIsAnalyzingFake] = useState(false);

  // OCR Scanning States
  const [isScanningOCR, setIsScanningOCR] = useState(false);
  const [ocrAutoFilledFields, setOcrAutoFilledFields] = useState([]);
  const [ocrWarning, setOcrWarning] = useState('');
  const cameraInputRef = useRef(null);
  const uploadInputRef = useRef(null);

  // AI states
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSuggestingPrice, setIsSuggestingPrice] = useState(false);
  const [aiPriceResult, setAiPriceResult] = useState(null);
  const [aiError, setAiError] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });

  // Moderation state
  const [moderationResult, setModerationResult] = useState(null);
  const [showModerationModal, setShowModerationModal] = useState(false);
  const [problematicFields, setProblematicFields] = useState([]);

  useEffect(() => {
    if (currentUser && currentUser.GraduatingSoonStatus) {
      setFormData((prev) => ({ ...prev, LeavingCampusSoonTag: true }));
    }
  }, [currentUser]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    if (problematicFields.includes(name)) {
      setProblematicFields((prev) => prev.filter((f) => f !== name));
    }

    if (ocrAutoFilledFields.includes(name)) {
      setOcrAutoFilledFields((prev) => prev.filter((f) => f !== name));
    }

    setFormData((prev) => {
      let data = { ...prev, [name]: val };

      if (name === 'FreecycleTag' && checked) {
        data.Price = 0;
      }

      if (name === 'PickupLocation' && value !== 'Department Blocks') {
        data.DepartmentPickup = '';
      }

      return data;
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // OCR Product Scanner Handler
  const handleOCRScan = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setIsScanningOCR(true);
    setOcrWarning('');
    setOcrAutoFilledFields([]);

    try {
      const res = await scanProductImageWithOCR(file);

      if (res) {
        setFormData((prev) => ({
          ...prev,
          ItemName: res.itemName || prev.ItemName,
          Category: res.category || prev.Category || 'Others',
          Condition: res.condition || prev.Condition || 'Good',
          Brand: res.brand || prev.Brand,
          Description: res.description || prev.Description,
        }));

        const filled = ['ItemName', 'Category', 'Condition', 'Description'];
        if (res.brand) filled.push('Brand');
        setOcrAutoFilledFields(filled);

        if (res.confidence === 'low') {
          setOcrWarning('Some information may be inaccurate. Please review before posting.');
        }

        setToast({ type: 'success', message: '📷 Product scanned! Form fields auto-filled.' });
      }
    } catch (err) {
      console.error('OCR scan error:', err);
      setToast({ type: 'error', message: 'Failed to scan product image. Please enter details manually.' });
    } finally {
      setIsScanningOCR(false);
    }
  };

  // AI Product Description Generator
  const handleGenerateAIDescription = async () => {
    if (!formData.ItemName.trim()) {
      setToast({ type: 'warning', message: 'Please enter a Product Name first to generate AI description.' });
      return;
    }

    if (
      formData.Description.trim() &&
      !window.confirm('Replace your existing description with AI generated content?')
    ) {
      return;
    }

    setIsGeneratingAI(true);
    setAiError('');

    try {
      const res = await generateAIDescription({
        itemName: formData.ItemName,
        category: formData.Category || 'Others',
        condition: formData.Condition || 'Good',
        price: formData.Price,
        extraInfo: formData.Description,
      });

      if (res) {
        let fullDesc = res.description;
        if (res.highlights && res.highlights.length > 0) {
          fullDesc += '\n\nKey Highlights:\n' + res.highlights.map((h) => `• ${h}`).join('\n');
        }

        setFormData((prev) => ({
          ...prev,
          ItemName: res.title || prev.ItemName,
          Description: fullDesc,
        }));

        setToast({ type: 'success', message: '✨ AI Description generated! You can edit it below.' });
      }
    } catch (err) {
      console.error('AI Description error:', err);
      setAiError('Failed to generate AI description. Please try again.');
      setToast({ type: 'error', message: 'AI generation error. Please try again.' });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Suggest Price with AI
  const handleSuggestAIPrice = async () => {
    if (!formData.ItemName.trim()) {
      setToast({ type: 'warning', message: 'Please enter a Product Name first for price recommendation.' });
      return;
    }

    setIsSuggestingPrice(true);
    setAiError('');
    setAiPriceResult(null);

    try {
      const res = await suggestAIPrice({
        itemName: formData.ItemName,
        category: formData.Category || 'Others',
        condition: formData.Condition || 'Good',
        brand: formData.Brand,
        purchaseYear: formData.PurchaseYear,
      });

      if (res) {
        setAiPriceResult(res);
        setToast({ type: 'success', message: '💰 AI Price recommendation ready!' });
      }
    } catch (err) {
      console.error('AI Price error:', err);
      setToast({ type: 'error', message: 'Unable to calculate price recommendation.' });
    } finally {
      setIsSuggestingPrice(false);
    }
  };

  const handleUseSuggestedPrice = () => {
    if (aiPriceResult?.recommendedPrice) {
      setFormData((prev) => ({ ...prev, Price: aiPriceResult.recommendedPrice }));
      setToast({ type: 'success', message: `Applied suggested price: ₹${aiPriceResult.recommendedPrice}` });
      setAiPriceResult(null);
    }
  };

  const handleKeepMyPrice = () => {
    setAiPriceResult(null);
    setToast({ type: 'info', message: 'Kept your custom price.' });
  };

  // Form Submit Handler with AI Moderation Pipeline
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert('Please login first.');
      navigate('/login');
      return;
    }

    setIsAnalyzingFake(true);

    try {
      const sellerListings = items.filter((i) => i.SellerEmail === currentUser.Email);

      const modRes = await detectFakeListing({
        itemName: formData.ItemName,
        category: formData.Category,
        condition: formData.Condition,
        price: Number(formData.Price) || 0,
        description: formData.Description,
        existingSellerListings: sellerListings,
      });

      setModerationResult(modRes);
      setProblematicFields(modRes.problematicFields || []);

      if (modRes.riskScore >= 30) {
        setShowModerationModal(true);
        setIsAnalyzingFake(false);
        return;
      }

      await publishListingToFirestore(modRes);
    } catch (err) {
      console.warn('Moderation error, proceeding to publish:', err);
      await publishListingToFirestore({ riskScore: 10, riskLevel: 'Low', detectedIssues: [] });
    } finally {
      setIsAnalyzingFake(false);
    }
  };

  // Publish Listing to Firestore + Save ListingModeration record
  const publishListingToFirestore = async (modRecord) => {
    setIsSubmitting(true);
    setShowModerationModal(false);

    try {
      let imageUrl = 'https://via.placeholder.com/300';

      if (imageFile) {
        const cloudData = new FormData();
        cloudData.append('file', imageFile);
        cloudData.append('upload_preset', 'campuscycle_upload');

        const response = await fetch('https://api.cloudinary.com/v1_1/dno433imc/image/upload', {
          method: 'POST',
          body: cloudData,
        });

        const data = await response.json();
        if (data.secure_url) {
          imageUrl = data.secure_url;
        }
      }

      const newItem = {
        ...formData,
        SellerEmail: currentUser?.Email || '',
        SellerName: currentUser?.Name || '',
        SellerDepartment: currentUser?.Department || '',
        SellerRating: currentUser?.SellerRating || 5.0,
        VerifiedBadge: true,
        Price: Number(formData.Price) || 0,
        DatePosted: serverTimestamp(),
        CreatedAt: serverTimestamp(),
        Status: 'Active',
        status: 'active',
        Sold: false,
        sold: false,
        Image: imageUrl,
      };

      const docRef = await addDoc(collection(db, 'Items'), newItem);

      try {
        await addDoc(collection(db, 'ListingModeration'), {
          ListingID: docRef.id,
          SellerUID: currentUser?.uid || currentUser?.Email || '',
          SellerEmail: currentUser?.Email || '',
          RiskScore: modRecord?.riskScore || 0,
          RiskLevel: modRecord?.riskLevel || 'Low',
          DetectedIssues: modRecord?.detectedIssues || [],
          CreatedAt: serverTimestamp(),
        });
      } catch (modErr) {
        console.warn('ListingModeration record error:', modErr);
      }

      setToast({ type: 'success', message: 'Product listing posted successfully!' });
      setTimeout(() => navigate('/home'), 1000);
    } catch (error) {
      console.error(error);
      setToast({ type: 'error', message: error.message || 'Failed to post item' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAutoFilled = (fieldName) => ocrAutoFilledFields.includes(fieldName);

  return (
    <div className="page-container" style={{ paddingBottom: '90px' }}>
      <div className="glass-card" style={{ padding: '24px', maxWidth: '600px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ margin: 0, color: 'var(--primary-dark)' }}>Post New Item</h2>

          {/* OCR Scan Action Buttons */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => cameraInputRef.current?.click()}
              disabled={isScanningOCR || isSubmitting}
              style={{ padding: '8px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', width: 'auto' }}
            >
              <Camera size={16} color="var(--primary-color)" /> Camera Scan
            </button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleOCRScan}
              style={{ display: 'none' }}
            />

            <button
              type="button"
              className="btn-secondary"
              onClick={() => uploadInputRef.current?.click()}
              disabled={isScanningOCR || isSubmitting}
              style={{ padding: '8px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px', width: 'auto' }}
            >
              <ScanText size={16} color="var(--primary-color)" /> Scan Product OCR
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              onChange={handleOCRScan}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        {/* OCR Processing Spinner */}
        {isScanningOCR && (
          <div style={{ padding: '14px', backgroundColor: 'rgba(22, 163, 74, 0.1)', color: 'var(--primary-dark)', borderRadius: 'var(--radius-md)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: '700' }}>
            <RefreshCw size={18} className="spin" />
            <span>Scanning product text with OCR & AI Vision...</span>
          </div>
        )}

        {/* OCR Confidence Warning */}
        {ocrWarning && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#D97706', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem', fontWeight: '700' }}>
            <AlertTriangle size={18} />
            <span>{ocrWarning}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Product Name */}
          <div>
            <label style={styles.label}>
              Product Name {isAutoFilled('ItemName') && <span style={styles.autoFilledTag}>✨ Auto-filled by OCR</span>}
            </label>
            <input
              type="text"
              name="ItemName"
              placeholder="e.g. Casio fx-991EX Calculator"
              className="input-field"
              value={formData.ItemName}
              onChange={handleChange}
              required
              style={{
                border: problematicFields.includes('ItemName')
                  ? '2px solid #EF4444'
                  : isAutoFilled('ItemName')
                  ? '2px solid #16A34A'
                  : undefined,
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
            <div>
              <label style={styles.label}>
                Category {isAutoFilled('Category') && <span style={styles.autoFilledTag}>✨ Auto-filled</span>}
              </label>
              <select
                name="Category"
                className="input-field"
                value={formData.Category}
                onChange={handleChange}
                required
                style={{
                  border: isAutoFilled('Category') ? '2px solid #16A34A' : undefined,
                }}
              >
                <option value="">Select Category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={styles.label}>
                Condition {isAutoFilled('Condition') && <span style={styles.autoFilledTag}>✨ Auto-filled</span>}
              </label>
              <select
                name="Condition"
                className="input-field"
                value={formData.Condition}
                onChange={handleChange}
                required
                style={{
                  border: isAutoFilled('Condition') ? '2px solid #16A34A' : undefined,
                }}
              >
                <option value="">Select Condition</option>
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>{cond}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Brand & Purchase Year */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
            <div>
              <label style={styles.label}>
                Brand (Optional) {isAutoFilled('Brand') && <span style={styles.autoFilledTag}>✨ Auto-filled</span>}
              </label>
              <input
                type="text"
                name="Brand"
                placeholder="e.g. Casio, Dell, HP"
                className="input-field"
                value={formData.Brand}
                onChange={handleChange}
                style={{
                  border: isAutoFilled('Brand') ? '2px solid #16A34A' : undefined,
                }}
              />
            </div>

            <div>
              <label style={styles.label}>Purchase Year (Optional)</label>
              <input
                type="number"
                name="PurchaseYear"
                placeholder="e.g. 2024"
                className="input-field"
                value={formData.PurchaseYear}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Price Input */}
          <div>
            <label style={styles.label}>Price (₹)</label>
            <input
              type="number"
              name="Price"
              placeholder="e.g. 850"
              className="input-field"
              value={formData.Price}
              onChange={handleChange}
              required={!formData.FreecycleTag}
              disabled={formData.FreecycleTag}
              style={{
                border: problematicFields.includes('Price') ? '2px solid #EF4444' : undefined,
              }}
            />
          </div>

          {/* AI Generator Action Bar */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleGenerateAIDescription}
              disabled={isGeneratingAI || isSubmitting || isAnalyzingFake || isScanningOCR}
              style={{
                flex: 1,
                minWidth: '170px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 14px',
                fontSize: '0.88rem',
                backgroundColor: 'rgba(47, 138, 74, 0.1)',
                color: 'var(--primary-dark)',
                border: '1px solid rgba(47, 138, 74, 0.3)',
              }}
            >
              {isGeneratingAI ? (
                <>
                  <RefreshCw size={16} className="spin" /> Generating...
                </>
              ) : (
                <>
                  <Sparkles size={16} color="var(--primary-color)" /> Generate with AI
                </>
              )}
            </button>

            {!formData.FreecycleTag && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleSuggestAIPrice}
                disabled={isSuggestingPrice || isSubmitting || isAnalyzingFake || isScanningOCR}
                style={{
                  flex: 1,
                  minWidth: '170px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  fontSize: '0.88rem',
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  color: '#2563EB',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                }}
              >
                {isSuggestingPrice ? (
                  <>
                    <RefreshCw size={16} className="spin" /> Calculating...
                  </>
                ) : (
                  <>
                    <DollarSign size={16} color="#2563EB" /> Suggest Price with AI
                  </>
                )}
              </button>
            )}
          </div>

          {/* AI Price Recommendation Card */}
          {aiPriceResult && !formData.FreecycleTag && (
            <div
              className="glass-card"
              style={{
                padding: '18px',
                backgroundColor: 'var(--surface-color)',
                border: '2px solid var(--primary-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, color: 'var(--primary-dark)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '1rem' }}>
                  <Sparkles size={18} color="var(--primary-color)" /> AI Price Recommendation
                </h4>
                <button type="button" onClick={handleKeepMyPrice} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px', textAlign: 'center' }}>
                <div style={{ padding: '10px', backgroundColor: 'var(--light-green)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Recommended</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary-dark)' }}>₹{aiPriceResult.recommendedPrice}</div>
                </div>

                <div style={{ padding: '10px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Suggested Range</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-main)', marginTop: '2px' }}>
                    ₹{aiPriceResult.minPrice} - ₹{aiPriceResult.maxPrice}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', lineHeight: '1.4', marginBottom: '14px', fontStyle: 'italic', paddingLeft: '8px', borderLeft: '3px solid var(--primary-color)' }}>
                "{aiPriceResult.reason}"
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleUseSuggestedPrice}
                  className="btn-primary"
                  style={{
                    flex: 1,
                    minWidth: '140px',
                    padding: '8px 14px',
                    fontSize: '0.85rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <Check size={16} /> Use Suggested Price
                </button>

                <button
                  type="button"
                  onClick={handleKeepMyPrice}
                  className="btn-secondary"
                  style={{
                    flex: 1,
                    minWidth: '120px',
                    padding: '8px 14px',
                    fontSize: '0.85rem',
                  }}
                >
                  Keep My Price
                </button>
              </div>
            </div>
          )}

          {/* Tags */}
          <div style={{ display: 'flex', gap: '20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                name="FreecycleTag"
                checked={formData.FreecycleTag}
                onChange={handleChange}
              />
              Mark as Free
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                name="LeavingCampusSoonTag"
                checked={formData.LeavingCampusSoonTag}
                onChange={handleChange}
              />
              Leaving Campus Soon
            </label>
          </div>

          {/* Smart Campus Meetup Location Picker */}
          <CampusLocationPicker
            selectedLocationName={formData.PickupLocation}
            selectedLat={formData.PickupLat || 11.6745}
            selectedLng={formData.PickupLng || 78.1408}
            onLocationChange={(loc) => {
              setFormData((prev) => ({
                ...prev,
                PickupLocation: loc.name,
                PickupLat: loc.lat,
                PickupLng: loc.lng,
                PickupDesc: loc.desc,
              }));
            }}
          />

          {formData.PickupLocation === 'Department Blocks' && (
            <div>
              <label style={styles.label}>Department Block</label>
              <select
                name="DepartmentPickup"
                className="input-field"
                value={formData.DepartmentPickup}
                onChange={handleChange}
                required
              >
                <option value="">Select Department</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          )}

          {/* Description Textarea */}
          <div>
            <label style={styles.label}>
              Description (Editable) {isAutoFilled('Description') && <span style={styles.autoFilledTag}>✨ Auto-filled by OCR</span>}
            </label>
            <textarea
              name="Description"
              className="input-field"
              rows="5"
              placeholder="Enter product description or click 'Scan Product OCR' / 'Generate with AI'..."
              value={formData.Description}
              onChange={handleChange}
              required
              style={{
                border: problematicFields.includes('Description')
                  ? '2px solid #EF4444'
                  : isAutoFilled('Description')
                  ? '2px solid #16A34A'
                  : undefined,
              }}
            />
          </div>

          <div>
            <label style={styles.label}>Item Image</label>
            <input type="file" accept="image/*" onChange={handleImageChange} />
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                style={{ width: '120px', marginTop: '10px', borderRadius: '8px', objectFit: 'cover' }}
              />
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isSubmitting || isGeneratingAI || isAnalyzingFake || isScanningOCR}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {isAnalyzingFake ? (
              <>
                <RefreshCw size={18} className="spin" /> Scanning listing with AI Moderation...
              </>
            ) : isSubmitting ? (
              'Posting Listing...'
            ) : (
              'Post Listing'
            )}
          </button>
        </form>
      </div>

      {/* AI Moderation Warning Modal */}
      {showModerationModal && moderationResult && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalContent}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={24} color={moderationResult.riskLevel === 'High' ? '#EF4444' : '#F59E0B'} />
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>AI Listing Safety Check</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModerationModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                fontSize: '0.85rem',
                fontWeight: '800',
                marginBottom: '16px',
                backgroundColor:
                  moderationResult.riskLevel === 'High'
                    ? 'rgba(239, 68, 68, 0.15)'
                    : 'rgba(245, 158, 11, 0.15)',
                color: moderationResult.riskLevel === 'High' ? '#EF4444' : '#D97706',
              }}
            >
              {moderationResult.riskLevel === 'High' ? '🔴 High Risk' : '🟡 Medium Risk'}{' '}
              (Score: {moderationResult.riskScore} / 100)
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '12px', lineHeight: '1.4' }}>
              Our AI content analysis detected potential issues with this listing:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {moderationResult.detectedIssues.map((issue, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    padding: '8px 12px',
                    backgroundColor: 'var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.83rem',
                    color: 'var(--text-main)',
                  }}
                >
                  <AlertTriangle size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{issue}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowModerationModal(false)}
                style={{ flex: 1, padding: '10px' }}
              >
                Edit Listing
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={() => publishListingToFirestore(moderationResult)}
                disabled={isSubmitting}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: moderationResult.riskLevel === 'High' ? '#DC2626' : undefined,
                }}
              >
                {isSubmitting ? 'Posting...' : 'Continue & Post'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />

      <style>{`
        .spin {
          animation: spinRotate 1s linear infinite;
        }
        @keyframes spinRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

const styles = {
  label: {
    fontWeight: '600',
    marginBottom: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '0.88rem',
  },
  autoFilledTag: {
    fontSize: '0.72rem',
    color: '#16A34A',
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    padding: '2px 8px',
    borderRadius: '10px',
    fontWeight: '700',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  },
  modalContent: {
    backgroundColor: 'var(--surface-color)',
    borderRadius: 'var(--radius-md)',
    padding: '20px',
    maxWidth: '460px',
    width: '100%',
    boxShadow: 'var(--shadow-lg)',
  },
};

export default PostItem;