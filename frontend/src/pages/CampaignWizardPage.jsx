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
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { PrivateDocViewerModal } from '../components/Modal';
import { campaignApi, categoryApi } from '../api/services';
import { getApiError, getFieldErrors } from '../api/client';
import { getTomorrowIso } from '../utils/format';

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

  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    purpose: '',
    description: '',
    targetAmount: '',
    deadline: '',
    consentShareDetails: false,
    contactPhone: '',
    contactEmail: '',
    bankAccountHolder: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
  });

  const [docType, setDocType] = useState('IMAGE');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    categoryApi.listActive().then((cats) => {
      setCategories(cats || []);
      if (!isEdit && cats?.length > 0) {
        setForm((f) => ({ ...f, categoryId: f.categoryId || String(cats[0].id) }));
      }
    });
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
        setForm({
          categoryId: String(detail.categoryId),
          title: detail.title || '',
          purpose: detail.purpose || '',
          description: detail.description || '',
          targetAmount: String(detail.targetAmount || ''),
          deadline: detail.deadline || '',
          consentShareDetails: Boolean(detail.consentShareDetails),
          contactPhone: ownerDetails.contactPhone || '',
          contactEmail: ownerDetails.contactEmail || '',
          bankAccountHolder: ownerDetails.bankAccountHolder || '',
          bankAccountNumber: ownerDetails.bankAccountNumber || '',
          bankIfsc: ownerDetails.bankIfsc || '',
          bankName: ownerDetails.bankName || '',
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
    else if (form.deadline <= new Date().toISOString().slice(0, 10)) {
      errs.deadline = 'Deadline must be a future date';
    }
    if (!form.description.trim()) errs.description = 'Description is required';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildPayload = () => ({
    categoryId: Number(form.categoryId),
    title: form.title.trim(),
    purpose: form.purpose.trim(),
    description: form.description.trim(),
    targetAmount: Number(form.targetAmount),
    deadline: form.deadline,
    consentShareDetails: Boolean(form.consentShareDetails),
    contactPhone: form.contactPhone.trim() || null,
    contactEmail: form.contactEmail.trim() || null,
    bankAccountHolder: form.bankAccountHolder.trim() || null,
    bankAccountNumber: form.bankAccountNumber.trim() || null,
    bankIfsc: form.bankIfsc.trim() || null,
    bankName: form.bankName.trim() || null,
  });

  const saveDraft = async (silent = false) => {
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
        saved = await campaignApi.update(campaignId, buildPayload());
      } else {
        saved = await campaignApi.create(buildPayload());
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

  const handleFileUpload = async (e) => {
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

    setUploading(true);
    try {
      const uploaded = await campaignApi.uploadDocument(targetId, docType, file);
      setDocs((prev) => [uploaded, ...prev]);
      setSuccess(`Uploaded ${uploaded.fileName} (${uploaded.docType}).`);
    } catch (err) {
      setError(getApiError(err, 'File upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleNext = async () => {
    if (step === 1 && !validateBasicStep()) return;
    if (step === 3 && !campaignId) {
      // Save draft before uploading documents on Step 4
      const saved = await saveDraft(true);
      if (!saved) return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmitForReview = async () => {
    const saved = await saveDraft(true);
    if (!saved) return;
    if (['DRAFT', 'CHANGES_REQUESTED'].includes(saved.status)) {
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

  if (loading) {
    return (
      <div>
        <Navbar minimal />
        <div className="empty-state" style={{ paddingTop: 100 }}><div className="spinner" /></div>
      </div>
    );
  }

  const isLiveEdit = isEdit && ['APPROVED', 'ACTIVE'].includes(status);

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

          <h1 style={{ margin: '0 0 4px', fontSize: 24, fontWeight: 800, color: 'var(--navy)' }}>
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
            </div>
          )}

          {/* STEP 4: Documents */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="notice-info">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Files are stored directly in PostgreSQL (no cloud storage). <strong>IMAGE</strong>{' '}
                  is public on active campaigns; <strong>IDENTITY</strong>, <strong>MEDICAL</strong>,
                  and <strong>FINANCIAL</strong> files are strictly private to you and Admins.
                </span>
              </div>

              <div
                style={{
                  border: '2px dashed var(--border-strong)',
                  borderRadius: 14,
                  padding: 24,
                  textAlign: 'center',
                  background: 'var(--surface-alt)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  {['IMAGE', 'IDENTITY', 'MEDICAL', 'FINANCIAL'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDocType(t)}
                      className={`btn btn-sm btn-rect ${docType === t ? 'btn-navy' : 'btn-outline'}`}
                    >
                      {t === 'IMAGE' ? <ImageIcon size={14} /> : <FileText size={14} />} {t}
                    </button>
                  ))}
                </div>
                <label className="btn btn-orange btn-rect" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                  <Upload size={16} />
                  {uploading ? 'Uploading...' : `Upload ${docType} File (Max 10MB)`}
                  <input
                    type="file"
                    accept={docType === 'IMAGE' ? 'image/jpeg,image/png,image/webp' : 'application/pdf,image/jpeg,image/png'}
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </label>
                <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                  {docType === 'IMAGE' ? 'Allowed: JPG, PNG, WEBP' : 'Allowed: PDF, JPG, PNG'}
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
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 16,
                  border: '1.5px solid var(--border-strong)',
                  borderRadius: 14,
                  background: form.consentShareDetails ? 'var(--green-soft)' : '#fff',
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
    </div>
  );
}
