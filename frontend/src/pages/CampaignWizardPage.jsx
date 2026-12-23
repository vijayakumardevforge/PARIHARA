import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  AlertTriangle,
  Send,
  Save,
  Share2,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Modal, PrivateDocViewerModal } from '../components/Modal';
import { campaignApi, categoryApi } from '../api/services';
import { getApiError, getFieldErrors } from '../api/client';
import { getTodayLocalIso, getTomorrowIso } from '../utils/format';

const NON_EDITABLE_STATUSES = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'REJECTED',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
  'SUSPENDED',
];

const STEPS = [
  { id: 1, label: 'Basic Info' },
  { id: 2, label: 'Contact Info' },
  { id: 3, label: 'Bank Info' },
  { id: 4, label: 'Documents' },
  { id: 5, label: 'Privacy' },
];

export function CampaignWizardPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [campaignId, setCampaignId] = useState(id ? Number(id) : null);
  const [status, setStatus] = useState('DRAFT');
  const [docs, setDocs] = useState([]);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [showPublicLinkPrompt, setShowPublicLinkPrompt] = useState(false);

  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    purpose: '',
    description: '',
    targetAmount: '',
    deadline: '',
    consentShareDetails: false,
    publicShareEnabled: false,
    contactPhone: '',
    contactEmail: '',
    bankAccountHolder: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
    upiId: '',
  });

  const [docType, setDocType] = useState('IDENTITY');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    categoryApi
      .listActive()
      .then((cats) => {
        const list = Array.isArray(cats) ? cats : [];
        setCategories(list);
        if (!isEdit && list.length > 0) {
          setForm((f) => ({ ...f, categoryId: f.categoryId || String(list[0].id) }));
        }
      })
      .catch(() => setCategories([]));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    let mounted = true;
    setLoading(true);
    Promise.all([campaignApi.getById(id), campaignApi.getOwnerDetails(id)])
      .then(([detail, ownerDetails]) => {
        if (!mounted) return;
        setCampaignId(detail.id);
        setStatus(detail.status);
        setDocs(detail.documents || []);
        if (['APPROVED', 'ACTIVE'].includes(detail.status)) {
          setDocType('IMAGE');
        }
        setForm({
          categoryId: String(detail.categoryId),
          title: detail.title || '',
          purpose: detail.purpose || '',
          description: detail.description || '',
          targetAmount: String(detail.targetAmount || ''),
          deadline: detail.deadline || '',
          consentShareDetails: Boolean(detail.consentShareDetails),
          publicShareEnabled: Boolean(detail.publicShareEnabled),
          contactPhone: ownerDetails.contactPhone || '',
          contactEmail: ownerDetails.contactEmail || '',
          bankAccountHolder: ownerDetails.bankAccountHolder || '',
          bankAccountNumber: ownerDetails.bankAccountNumber || '',
          bankIfsc: ownerDetails.bankIfsc || '',
          bankName: ownerDetails.bankName || '',
          upiId: ownerDetails.upiId || '',
        });
      })
      .catch((err) => {
        if (mounted) setError(getApiError(err, 'Failed to load campaign for editing.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, isEdit]);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (fieldErrors[k]) setFieldErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const validateBasicStep = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.purpose.trim()) errs.purpose = 'Purpose is required';
    if (!form.categoryId) errs.categoryId = 'Category is required';
    if (!form.targetAmount || Number(form.targetAmount) < 1) errs.targetAmount = 'Target must be at least ₹1';
    if (!form.deadline) errs.deadline = 'Deadline is required';
    else if (form.deadline <= getTodayLocalIso()) {
      errs.deadline = 'Deadline must be a future date';
    }
    if (!form.description.trim()) errs.description = 'Description is required';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildPayload = (overrideConsent = null, overridePublicShare = null) => ({
    categoryId: Number(form.categoryId),
    title: form.title.trim(),
    purpose: form.purpose.trim(),
    description: form.description.trim(),
    targetAmount: Number(form.targetAmount),
    deadline: form.deadline,
    consentShareDetails: overrideConsent !== null ? Boolean(overrideConsent) : Boolean(form.consentShareDetails),
    publicShareEnabled: overridePublicShare !== null ? Boolean(overridePublicShare) : Boolean(form.publicShareEnabled),
    contactPhone: form.contactPhone.trim() || null,
    contactEmail: form.contactEmail.trim() || null,
    bankAccountHolder: form.bankAccountHolder.trim() || null,
    bankAccountNumber: form.bankAccountNumber.trim() || null,
    bankIfsc: form.bankIfsc.trim() || null,
    bankName: form.bankName.trim() || null,
    upiId: form.upiId.trim() || null,
  });

  const saveDraft = async (silent = false, overrideConsent = null, overridePublicShare = null) => {
    if (!validateBasicStep()) {
      setStep(1);
      return null;
    }
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      let saved;
      if (campaignId) {
        saved = await campaignApi.update(campaignId, buildPayload(overrideConsent, overridePublicShare));
      } else {
        saved = await campaignApi.create(buildPayload(overrideConsent, overridePublicShare));
        setCampaignId(saved.id);
      }
      setStatus(saved.status);
      setDocs(saved.documents || docs);
      if (!silent) setSuccess(`Saved campaign (${saved.uniqueRef}) in status: ${saved.status}.`);
      return saved;
    } catch (err) {
      setError(getApiError(err));
      setFieldErrors(getFieldErrors(err));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e, overrideType = null) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');

    let targetId = campaignId;
    if (!targetId) {
      const saved = await saveDraft(true);
      if (!saved) return;
      targetId = saved.id;
    }

    const activeType = overrideType || docType;
    setUploading(true);
    try {
      const uploaded = await campaignApi.uploadDocument(targetId, activeType, file);
      setDocs((prev) => [uploaded, ...prev]);
      setSuccess(`Uploaded ${uploaded.fileName} (${uploaded.docType}).`);
    } catch (err) {
      setError(getApiError(err, 'File upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const latestUpiQrDoc = docs.find((d) => d.docType === 'UPI_QR');

  const handleNext = async () => {
    if (step === 1 && !validateBasicStep()) return;
    if (step === 3 && !campaignId) {
      // Save draft before uploading documents on Step 4
      const saved = await saveDraft(true);
      if (!saved) return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const hasConsentDetails = () => {
    const hasContact = Boolean(form.contactPhone.trim() || form.contactEmail.trim());
    const hasBank = Boolean(
      form.bankAccountHolder.trim() &&
      form.bankAccountNumber.trim() &&
      form.bankIfsc.trim() &&
      form.bankName.trim()
    );
    const hasUpi = Boolean(form.upiId.trim() || latestUpiQrDoc);
    return hasContact && (hasBank || hasUpi);
  };

  const finalizeSubmit = async (consentToSave, publicShareToSave) => {
    const saved = await saveDraft(true, consentToSave, publicShareToSave);
    if (!saved) return;
    if (['DRAFT', 'CHANGES_REQUESTED'].includes(saved.status)) {
      const allDocs = docs.length > 0 ? docs : saved.documents || [];
      if (!allDocs.some((d) => d.docType === 'IDENTITY')) {
        setError('Please upload an IDENTITY verification document (ID proof) in Step 4 before submitting for Admin review.');
        setStep(4);
        setDocType('IDENTITY');
        return;
      }
      setSaving(true);
      try {
        await campaignApi.submit(saved.id);
        navigate('/recipient');
      } catch (err) {
        setError(getApiError(err));
      } finally {
        setSaving(false);
      }
    } else {
      navigate('/recipient');
    }
  };

  const handleSubmitForReview = async () => {
    if (form.consentShareDetails && !hasConsentDetails()) {
      setError('Please complete contact info and all bank details before enabling disclosure consent.');
      return;
    }
    let consentToSave = form.consentShareDetails;
    if (['DRAFT', 'CHANGES_REQUESTED'].includes(status) && !form.consentShareDetails) {
      if (!hasConsentDetails()) {
        setError('Please complete Contact info (Step 2) and Bank or UPI details (Step 3), then enable Sharing Consent below so Donors can support this campaign once approved.');
        return;
      }
      const enableNow = window.confirm(
        'Sharing Consent is currently OFF.\n\nWithout enabling it, Donors will see "Details Not Shared" and cannot view your bank/UPI details or log support claims even after Admin approval.\n\nClick OK to enable Sharing Consent and submit now, or Cancel to stay on Step 5.'
      );
      if (!enableNow) return;
      consentToSave = true;
      setField('consentShareDetails', true);
    }
    if (['DRAFT', 'CHANGES_REQUESTED'].includes(status) && !form.publicShareEnabled) {
      setShowPublicLinkPrompt(true);
      return;
    }
    await finalizeSubmit(consentToSave, form.publicShareEnabled);
  };

  if (loading) {
    return (
      <div>
        <Navbar minimal />
        <div className="empty-state" style={{ paddingTop: 100 }}><div className="spinner" /></div>
      </div>
    );
  }

  if (isEdit && NON_EDITABLE_STATUSES.includes(status)) {
    return (
      <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
        <Navbar minimal />
        <div className="container" style={{ maxWidth: 640, paddingTop: 48 }}>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--navy)', marginTop: 0 }}>Campaign Cannot Be Edited</h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              This campaign is currently in <strong>{status}</strong> status and cannot be modified here.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 18 }}>
              <Link to={`/campaigns/${campaignId}`} className="btn btn-outline btn-rect">
                View Campaign
              </Link>
              <Link to="/recipient" className="btn btn-navy btn-rect">
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isLiveEdit = isEdit && ['APPROVED', 'ACTIVE'].includes(status);
  const canUploadAllDocs = ['DRAFT', 'CHANGES_REQUESTED'].includes(status);
  const canUploadPublicMediaOnly = ['APPROVED', 'ACTIVE'].includes(status);
  const canUploadType = (type) => canUploadAllDocs || (canUploadPublicMediaOnly && (type === 'IMAGE' || type === 'UPI_QR'));
  const canUploadCurrentType = canUploadType(docType);
  const canUploadUpiQr = canUploadType('UPI_QR');

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
      <Navbar minimal />

      <div className="container" style={{ maxWidth: 820, paddingTop: 28 }}>
        <Link
          to="/recipient"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16 }}
        >
          <ArrowLeft size={16} /> Back to Recipient Dashboard
        </Link>

        <div className="card card-padded">
          {/* 5-Step Stepper matching mockup */}
          <div className="stepper">
            {STEPS.map((s) => {
              const cls = step === s.id ? 'active' : step > s.id ? 'done' : '';
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`step-node ${cls}`}
                  onClick={() => {
                    if (s.id > 1 && !validateBasicStep()) return;
                    setStep(s.id);
                  }}
                >
                  <span className="step-circle">{step > s.id ? <Check size={16} /> : s.id}</span>
                  <span className="step-label">{s.label}</span>
                </button>
              );
            })}
          </div>

          <h1 className="section-title section-title-accent" style={{ margin: '0 0 4px', fontSize: 24 }}>
            {isEdit ? 'Edit Campaign' : 'Create Campaign'}
          </h1>
          <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--text-secondary)' }}>
            Share details about your need to seek direct off-platform support.
          </p>

          {isLiveEdit && (
            <div className="notice-amber" style={{ marginBottom: 16 }}>
              <AlertTriangle size={17} style={{ flexShrink: 0 }} />
              <span>
                This campaign is currently <strong>{status}</strong>. Changing category, purpose,
                target amount, deadline, contact or bank details will automatically send it back to{' '}
                <strong>Pending Review</strong>.
              </span>
            </div>
          )}

          {error && <div className="notice-error" style={{ marginBottom: 16 }}>{error}</div>}
          {success && <div className="notice-green" style={{ marginBottom: 16 }}>{success}</div>}

          {/* STEP 1: Basic Info */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Campaign Title <span className="req">*</span></label>
                  <input
                    className={`form-input ${fieldErrors.title ? 'is-error' : ''}`}
                    placeholder="Enter campaign title"
                    maxLength={200}
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                  />
                  {fieldErrors.title && <span className="form-error">{fieldErrors.title}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose <span className="req">*</span></label>
                  <input
                    className={`form-input ${fieldErrors.purpose ? 'is-error' : ''}`}
                    placeholder="Short purpose (e.g. Semester tuition fees)"
                    maxLength={250}
                    value={form.purpose}
                    onChange={(e) => setField('purpose', e.target.value)}
                  />
                  {fieldErrors.purpose && <span className="form-error">{fieldErrors.purpose}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Category <span className="req">*</span></label>
                  <select
                    className={`form-select ${fieldErrors.categoryId ? 'is-error' : ''}`}
                    value={form.categoryId}
                    onChange={(e) => setField('categoryId', e.target.value)}
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                  {fieldErrors.categoryId && <span className="form-error">{fieldErrors.categoryId}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Target Amount (₹) <span className="req">*</span></label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    className={`form-input ${fieldErrors.targetAmount ? 'is-error' : ''}`}
                    placeholder="Enter amount in INR"
                    value={form.targetAmount}
                    onChange={(e) => setField('targetAmount', e.target.value)}
                  />
                  {fieldErrors.targetAmount && <span className="form-error">{fieldErrors.targetAmount}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Deadline <span className="req">*</span></label>
                <input
                  type="date"
                  min={getTomorrowIso()}
                  className={`form-input ${fieldErrors.deadline ? 'is-error' : ''}`}
                  style={{ maxWidth: 260 }}
                  value={form.deadline}
                  onChange={(e) => setField('deadline', e.target.value)}
                />
                {fieldErrors.deadline && <span className="form-error">{fieldErrors.deadline}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Full Description <span className="req">*</span></label>
                <textarea
                  rows={5}
                  className={`form-textarea ${fieldErrors.description ? 'is-error' : ''}`}
                  placeholder="Describe your situation, how funds will be used, and timeline..."
                  value={form.description}
                  onChange={(e) => setField('description', e.target.value)}
                />
                {fieldErrors.description && <span className="form-error">{fieldErrors.description}</span>}
              </div>
            </div>
          )}

          {/* STEP 2: Contact Info */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="notice-info">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Contact details are NEVER shown publicly. They are revealed only to logged-in
                  users when your campaign is Approved/Active and you enable sharing consent.
                </span>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    className="form-input"
                    maxLength={30}
                    placeholder="+91 98765 43210"
                    value={form.contactPhone}
                    onChange={(e) => setField('contactPhone', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input
                    type="email"
                    className="form-input"
                    maxLength={180}
                    placeholder="you@example.com"
                    value={form.contactEmail}
                    onChange={(e) => setField('contactEmail', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Bank Info */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="notice-info">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Parihara does not process transfers. These details are shared only under the
                  triple-gate rule so supporters can transfer directly to you off-platform.
                </span>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Account Holder Name</label>
                  <input
                    className="form-input"
                    maxLength={150}
                    placeholder="Full name as per bank"
                    value={form.bankAccountHolder}
                    onChange={(e) => setField('bankAccountHolder', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input
                    className="form-input"
                    maxLength={150}
                    placeholder="e.g. State Bank of India"
                    value={form.bankName}
                    onChange={(e) => setField('bankName', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Number</label>
                  <input
                    className="form-input"
                    maxLength={50}
                    placeholder="Bank account number"
                    value={form.bankAccountNumber}
                    onChange={(e) => setField('bankAccountNumber', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">IFSC Code</label>
                  <input
                    className="form-input"
                    maxLength={20}
                    placeholder="e.g. SBIN0001234"
                    value={form.bankIfsc}
                    onChange={(e) => setField('bankIfsc', e.target.value.toUpperCase())}
                  />
                </div>
              </div>

              {/* Optional UPI Info (Static Information Only — No Payment Handling) */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 16,
                  background: 'var(--surface-alt)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--navy)' }}>
                    Additional UPI Info (Optional)
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Provide your UPI ID or upload a static UPI QR code image if you have one. Parihara
                    does not manage or process UPI transactions — this is shared strictly as optional
                    reference info under the triple-gate rule.
                  </p>
                </div>

                <div className="form-grid-2" style={{ alignItems: 'end' }}>
                  <div className="form-group">
                    <label className="form-label">UPI ID (Optional)</label>
                    <input
                      className="form-input"
                      maxLength={100}
                      placeholder="e.g. name@okaxis / 9876543210@ybl"
                      value={form.upiId}
                      onChange={(e) => setField('upiId', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">UPI QR Code Image (Optional)</label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <label
                        className={`btn btn-outline btn-sm btn-rect ${!canUploadUpiQr ? 'disabled' : ''}`}
                        style={{ cursor: !canUploadUpiQr ? 'not-allowed' : uploading ? 'wait' : 'pointer' }}
                      >
                        <Upload size={14} />
                        {uploading ? 'Uploading...' : latestUpiQrDoc ? 'Replace QR Image' : 'Upload QR Image'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileUpload(e, 'UPI_QR')}
                          disabled={uploading || !canUploadUpiQr}
                        />
                      </label>
                      {latestUpiQrDoc && (
                        <button
                          type="button"
                          className="btn btn-navy btn-sm btn-rect"
                          onClick={() => setViewingDoc(latestUpiQrDoc)}
                        >
                          Preview QR ({latestUpiQrDoc.fileName})
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Documents */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="notice-info">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Files are stored in PostgreSQL (no cloud storage). <strong>IDENTITY (Required)</strong>,{' '}
                  <strong>MEDICAL</strong>, and <strong>FINANCIAL</strong> proof stay private to you and Admins.{' '}
                  Use <strong>IMAGE</strong> only for a campaign cover photo — do <strong>not</strong> upload
                  IDs or certificates under IMAGE because IMAGE is shown publicly on campaign cards.
                </span>
              </div>

              {canUploadPublicMediaOnly ? (
                <div className="notice-amber">
                  <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                  <span>
                    Verification documents (<strong>IDENTITY</strong>, <strong>MEDICAL</strong>,{' '}
                    <strong>FINANCIAL</strong>) are locked while this campaign is <strong>{status}</strong>.
                    You can still update the <strong>IMAGE (Public Cover)</strong> and{' '}
                    <strong>UPI_QR</strong> below.
                  </span>
                </div>
              ) : !canUploadAllDocs && (
                <div className="notice-amber">
                  <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                  <span>
                    New document uploads are locked while this campaign is <strong>{status}</strong>.
                    Only campaigns in Draft or Changes Requested status can upload files.
                  </span>
                </div>
              )}

              <div
                style={{
                  border: '2px dashed var(--border-strong)',
                  borderRadius: 14,
                  padding: 24,
                  textAlign: 'center',
                  background: 'var(--surface-alt)',
                  opacity: canUploadAllDocs || canUploadPublicMediaOnly ? 1 : 0.6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  {[
                    { key: 'IDENTITY', label: 'IDENTITY (Private Required)' },
                    { key: 'MEDICAL', label: 'MEDICAL (Private)' },
                    { key: 'FINANCIAL', label: 'FINANCIAL (Private)' },
                    { key: 'IMAGE', label: 'IMAGE (Public Cover)' },
                    { key: 'UPI_QR', label: 'UPI_QR (Private QR)' },
                  ].map((t) => {
                    const typeAllowed = canUploadType(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => typeAllowed && setDocType(t.key)}
                        className={`btn btn-sm btn-rect ${docType === t.key ? 'btn-navy' : 'btn-outline'}`}
                        disabled={!typeAllowed}
                        style={{ opacity: typeAllowed ? 1 : 0.5, cursor: typeAllowed ? 'pointer' : 'not-allowed' }}
                      >
                        {t.key === 'IMAGE' || t.key === 'UPI_QR' ? <ImageIcon size={14} /> : <FileText size={14} />} {t.label}
                      </button>
                    );
                  })}
                </div>
                <label
                  className={`btn btn-orange btn-rect ${!canUploadCurrentType ? 'disabled' : ''}`}
                  style={{ cursor: !canUploadCurrentType ? 'not-allowed' : uploading ? 'wait' : 'pointer' }}
                >
                  <Upload size={16} />
                  {uploading ? 'Uploading...' : `Upload ${docType} File (Max 10MB)`}
                  <input
                    type="file"
                    accept={docType === 'IMAGE' || docType === 'UPI_QR' ? 'image/jpeg,image/png,image/webp' : 'application/pdf,image/jpeg,image/png'}
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                    disabled={uploading || !canUploadCurrentType}
                  />
                </label>
                <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  {docType === 'IMAGE' || docType === 'UPI_QR' ? 'Allowed: JPG, PNG, WEBP' : 'Allowed: PDF, JPG, PNG'}
                </p>
              </div>

              {docs.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <h4 style={{ margin: '4px 0', color: 'var(--navy)' }}>Uploaded Files ({docs.length})</h4>
                  {docs.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        background: '#fff',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className={`badge ${d.docType === 'IMAGE' ? 'badge-active' : 'badge-warning'}`}>
                          {d.docType}
                        </span>
                        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{d.fileName}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm btn-rect"
                        onClick={() => setViewingDoc(d)}
                      >
                        Preview
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Privacy & Submit */}
          {step === 5 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="notice-amber">
                <ShieldCheck size={17} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Mandatory Admin Verification:</strong> Submitted campaigns stay hidden from Donors
                  until an Admin verifies your <strong>IDENTITY</strong> proof and supporting documents.
                </span>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 16,
                  border: form.consentShareDetails ? '1.5px solid var(--forest)' : '1.5px solid var(--border-strong)',
                  borderRadius: 14,
                  background: form.consentShareDetails ? 'var(--sage-soft)' : '#fff',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.consentShareDetails}
                  onChange={(e) => setField('consentShareDetails', e.target.checked)}
                  style={{ marginTop: 3, width: 18, height: 18 }}
                />
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    Consent to Share Contact &amp; Bank Details (Triple-Gate Protected)
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    When enabled, my contact and bank details will be shown <strong>only</strong> to
                    logged-in users <strong>while</strong> this campaign is Approved or Active. I
                    can revoke this consent anytime.
                  </div>
                </div>
              </label>

              {!form.consentShareDetails && (
                <div className="notice-amber">
                  <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                  <span>
                    If this consent checkbox remains unchecked, Donors will see <strong>Details Not Shared</strong> and will not be able to send support or log claims even after Admin approves your campaign.
                  </span>
                </div>
              )}

              {form.consentShareDetails && !hasConsentDetails() && (
                <div className="notice-amber">
                  <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                  <span>
                    Contact phone or email plus bank details (or optional UPI details) are required
                    before enabling consent.
                  </span>
                </div>
              )}

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 16,
                  border: form.publicShareEnabled ? '1.5px solid var(--forest)' : '1.5px solid var(--border-strong)',
                  borderRadius: 14,
                  background: form.publicShareEnabled ? 'var(--sage-soft)' : '#fff',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.publicShareEnabled}
                  onChange={(e) => setField('publicShareEnabled', e.target.checked)}
                  style={{ marginTop: 3, width: 18, height: 18 }}
                />
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Share2 size={15} /> Add Public Share Link to this Campaign
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    When enabled, a <strong>Share</strong> button is added to this campaign section so any user
                    can generate and open a public link to view this campaign.
                  </div>
                </div>
              </label>

              <div className="card" style={{ padding: 16, background: 'var(--surface-alt)', fontSize: 13.5 }}>
                <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 8 }}>Summary</div>
                <div className="form-grid-2">
                  <div>Title: <strong>{form.title || '—'}</strong></div>
                  <div>Target: <strong>₹{form.targetAmount || '0'}</strong></div>
                  <div>Deadline: <strong>{form.deadline || '—'}</strong></div>
                  <div>Documents: <strong>{docs.length} uploaded</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Action Buttons matching mockup */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginTop: 28,
              paddingTop: 20,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to="/recipient" className="btn btn-outline btn-rect">
                Cancel
              </Link>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => saveDraft(false)} disabled={saving}>
                <Save size={15} /> {saving ? 'Saving...' : 'Save as Draft'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {step > 1 && (
                <button type="button" className="btn btn-outline btn-rect" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={15} /> Back
                </button>
              )}
              {step < 5 ? (
                <button type="button" className="btn btn-orange btn-rect" onClick={handleNext} disabled={saving}>
                  Next <ArrowRight size={15} />
                </button>
              ) : (
                <button type="button" className="btn btn-navy btn-rect" onClick={handleSubmitForReview} disabled={saving}>
                  <Send size={15} />
                  {['DRAFT', 'CHANGES_REQUESTED'].includes(status) ? 'Submit for Review' : 'Save Changes'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {viewingDoc && <PrivateDocViewerModal doc={viewingDoc} onClose={() => setViewingDoc(null)} />}
      {showPublicLinkPrompt && (
        <Modal title="Add Public Share Link?" onClose={() => setShowPublicLinkPrompt(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Do you want to add a <strong>Public Share Link</strong> to this campaign?
              <br />
              If you click <strong>OK, Add Public Link</strong>, a Share button will appear in this campaign
              section so anyone can generate and open the public link to view your campaign.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-rect"
                onClick={async () => {
                  setShowPublicLinkPrompt(false);
                  await finalizeSubmit(form.consentShareDetails, false);
                }}
              >
                Skip (No Public Link)
              </button>
              <button
                type="button"
                className="btn btn-navy btn-rect"
                onClick={async () => {
                  setField('publicShareEnabled', true);
                  setShowPublicLinkPrompt(false);
                  await finalizeSubmit(form.consentShareDetails, true);
                }}
              >
                <Share2 size={15} /> OK, Add Public Link
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
