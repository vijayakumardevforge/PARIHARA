import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Users,
  Phone,
  Mail,
  User,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Info,
  Lock,
  Copy,
  Flag,
  IndianRupee,
  FileText,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { StatusBadge, VerifiedBadge, CategoryPill } from '../components/Badges';
import { Modal, PrivateDocViewerModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { campaignApi } from '../api/services';
import { getApiError, getDocumentUrl } from '../api/client';
import {
  formatDate,
  formatINR,
  getCategoryFallbackImage,
  getProgressPercent,
  timeAgo,
} from '../utils/format';

export function CampaignDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated, user, hasRole } = useAuth();

  const [campaign, setCampaign] = useState(null);
  const [acks, setAcks] = useState([]);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  // Modals
  const [showAckModal, setShowAckModal] = useState(false);
  const [ackForm, setAckForm] = useState({ amount: '', acknowledgementNote: '' });
  const [ackMsg, setAckMsg] = useState({ type: '', text: '' });
  const [ackSaving, setAckSaving] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: '', details: '' });
  const [reportMsg, setReportMsg] = useState({ type: '', text: '' });
  const [reportSaving, setReportSaving] = useState(false);

  const [viewingDoc, setViewingDoc] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [detail, ackList] = await Promise.all([
        campaignApi.getById(id),
        campaignApi.listAcknowledgements(id).catch(() => []),
      ]);
      setCampaign(detail);
      setAcks(ackList);
    } catch (err) {
      setError(getApiError(err, 'Unable to load campaign details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, isAuthenticated]);

  const handleCopy = (label, value) => {
    navigator.clipboard?.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(''), 1800);
  };

  const handleRecordSupport = async (e) => {
    e.preventDefault();
    setAckMsg({ type: '', text: '' });
    if (!ackForm.amount || Number(ackForm.amount) <= 0) {
      setAckMsg({ type: 'error', text: 'Enter an amount greater than 0.' });
      return;
    }
    setAckSaving(true);
    try {
      await campaignApi.recordAcknowledgement(id, {
        amount: Number(ackForm.amount),
        acknowledgementNote: ackForm.acknowledgementNote.trim() || undefined,
      });
      setAckMsg({
        type: 'success',
        text: 'Self-reported support recorded (marked as unverified). Thank you!',
      });
      setAckForm({ amount: '', acknowledgementNote: '' });
      setTimeout(() => {
        setShowAckModal(false);
        setAckMsg({ type: '', text: '' });
        loadData();
      }, 900);
    } catch (err) {
      setAckMsg({ type: 'error', text: getApiError(err) });
    } finally {
      setAckSaving(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    setReportMsg({ type: '', text: '' });
    if (!reportForm.reason.trim() || !reportForm.details.trim()) {
      setReportMsg({ type: 'error', text: 'Reason and details are required.' });
      return;
    }
    setReportSaving(true);
    try {
      await campaignApi.submitComplaint(id, {
        reason: reportForm.reason.trim(),
        details: reportForm.details.trim(),
      });
      setReportMsg({ type: 'success', text: 'Report submitted to Admin moderation queue.' });
      setReportForm({ reason: '', details: '' });
      setTimeout(() => {
        setShowReportModal(false);
        setReportMsg({ type: '', text: '' });
      }, 1000);
    } catch (err) {
      setReportMsg({ type: 'error', text: getApiError(err) });
    } finally {
      setReportSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar minimal />
        <div className="empty-state" style={{ paddingTop: 100 }}>
          <div className="spinner" />
          <p>Loading campaign details...</p>
        </div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div>
        <Navbar minimal />
        <div className="container" style={{ padding: '64px 24px', maxWidth: 600 }}>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--navy)', marginTop: 0 }}>Campaign Unavailable</h2>
            <p style={{ color: 'var(--text-secondary)' }}>{error || 'Campaign not found.'}</p>
            <Link to="/" className="btn btn-navy">
              <ArrowLeft size={16} /> Back to Campaigns
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pct = getProgressPercent(campaign.reportedReceivedAmount, campaign.targetAmount);
  const publicImages = (campaign.documents || []).filter((d) => d.docType === 'IMAGE');
  const privateDocs = (campaign.documents || []).filter((d) => d.docType !== 'IMAGE');
  const isOwner = user && campaign.recipientId === user.id;
  const canRecordSupport =
    isAuthenticated && hasRole('DONOR') && !isOwner && campaign.status === 'ACTIVE';

  const heroImgSrc =
    publicImages[activeImgIdx]
      ? getDocumentUrl(publicImages[activeImgIdx].id)
      : getCategoryFallbackImage(campaign.categoryName);

  const support = campaign.directSupportDetails;

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
      <Navbar minimal />

      <div className="container" style={{ paddingTop: 22 }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13.5,
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: 16,
          }}
        >
          <ArrowLeft size={16} /> Back to Campaigns
        </Link>

        {/* Main 3-Column Hero Card */}
        <div className="card card-padded">
          <div className="detail-grid">
            {/* Left: Image & Thumbnails */}
            <div>
              <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', height: 260, background: '#e6eef7' }}>
                <img
                  src={heroImgSrc}
                  alt={campaign.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    e.currentTarget.src = getCategoryFallbackImage(campaign.categoryName);
                  }}
                />
                {campaign.verified && (
                  <div style={{ position: 'absolute', top: 12, left: 12 }}>
                    <VerifiedBadge />
                  </div>
                )}
              </div>

              {publicImages.length > 1 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 10 }}>
                  {publicImages.slice(0, 4).map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImgIdx(i)}
                      style={{
                        padding: 0,
                        border: activeImgIdx === i ? '2px solid var(--navy)' : '1px solid var(--border)',
                        borderRadius: 8,
                        overflow: 'hidden',
                        height: 56,
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={getDocumentUrl(img.id)}
                        alt={img.fileName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </button>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                Ref: <strong>{campaign.uniqueRef}</strong>
              </div>
            </div>

            {/* Center: Core Details & KPI Row */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 800, color: 'var(--navy)' }}>
                  {campaign.title}
                </h1>
                <p style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>
                  {campaign.purpose}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <CategoryPill name={campaign.categoryName} />
                <StatusBadge status={campaign.status} />
                {campaign.verified && (
                  <span className="badge badge-muted">
                    <ShieldCheck size={12} /> Admin Verified
                  </span>
                )}
              </div>

              <div className="kpi-mini-row">
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: '#e6f0fb', color: '#0f3a63' }}
                  >
                    <IndianRupee size={16} />
                  </div>
                  <div className="kpi-mini-val">{formatINR(campaign.targetAmount)}</div>
                  <div className="kpi-mini-lbl">Target Amount</div>
                </div>
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: '#e8f8ee', color: '#16a34a' }}
                  >
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="kpi-mini-val">{formatINR(campaign.reportedReceivedAmount)}</div>
                  <div className="kpi-mini-lbl">Received (Reported)</div>
                </div>
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: '#f3e8ff', color: '#7c3aed' }}
                  >
                    <IndianRupee size={16} />
                  </div>
                  <div className="kpi-mini-val">{formatINR(campaign.remainingAmount)}</div>
                  <div className="kpi-mini-lbl">Remaining</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="progress-track" style={{ flex: 1 }}>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <strong style={{ color: 'var(--navy)', fontSize: 14 }}>{pct}%</strong>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} /> Deadline: <strong>{formatDate(campaign.deadline)}</strong>
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Users size={15} /> <strong>{campaign.supporterCount}</strong> Supporters
                </span>
              </div>

              {campaign.adminRemarks && (
                <div className="notice-amber">
                  <ShieldCheck size={16} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Admin Note:</strong> {campaign.adminRemarks}
                  </span>
                </div>
              )}
            </div>

            {/* Right: Triple-Gated Recipient Information Card */}
            <aside className="detail-sidebar-right">
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: 18,
                  background: 'var(--surface-alt)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--navy)', fontWeight: 700 }}>
                  <User size={18} />
                  <span>Recipient Information</span>
                </div>

                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                  {campaign.recipientName}
                </div>

                {support ? (
                  <>
                    {support.contactPhone && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13.5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)' }}>
                          <Phone size={14} /> {support.contactPhone}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 6px' }}
                          onClick={() => handleCopy('phone', support.contactPhone)}
                        >
                          {copied === 'phone' ? <CheckCircle2 size={13} color="#16a34a" /> : <Copy size={13} />}
                        </button>
                      </div>
                    )}
                    {support.contactEmail && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                          <Mail size={14} style={{ flexShrink: 0 }} /> {support.contactEmail}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 6px' }}
                          onClick={() => handleCopy('email', support.contactEmail)}
                        >
                          {copied === 'email' ? <CheckCircle2 size={13} color="#16a34a" /> : <Copy size={13} />}
                        </button>
                      </div>
                    )}

                    {(support.bankAccountNumber || support.bankIfsc) && (
                      <div
                        style={{
                          background: '#fff',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          padding: 12,
                          fontSize: 12.5,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--navy)' }}>
                          <Landmark size={14} /> Direct Bank Transfer Details
                        </div>
                        {support.bankAccountHolder && <div>Holder: <strong>{support.bankAccountHolder}</strong></div>}
                        {support.bankName && <div>Bank: <strong>{support.bankName}</strong></div>}
                        {support.bankAccountNumber && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>A/C: <strong>{support.bankAccountNumber}</strong></span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 5px' }}
                              onClick={() => handleCopy('acc', support.bankAccountNumber)}
                            >
                              {copied === 'acc' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                            </button>
                          </div>
                        )}
                        {support.bankIfsc && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>IFSC: <strong>{support.bankIfsc}</strong></span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 5px' }}
                              onClick={() => handleCopy('ifsc', support.bankIfsc)}
                            >
                              {copied === 'ifsc' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="notice-green">
                      <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>Contact &amp; bank details are shared per the recipient&apos;s explicit consent.</span>
                    </div>
                  </>
                ) : !isAuthenticated ? (
                  <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, color: 'var(--navy)', fontSize: 13.5, marginBottom: 6 }}>
                      <Lock size={15} /> Login Required
                    </div>
                    <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      For recipient privacy, contact and bank details are hidden from logged-out visitors.
                    </p>
                    <Link to="/login" className="btn btn-navy btn-sm btn-block btn-rect">
                      Login to View Details
                    </Link>
                  </div>
                ) : (
                  <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, color: 'var(--text)', fontSize: 13, marginBottom: 4 }}>
                      <Lock size={15} /> Details Not Shared
                    </div>
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {campaign.status === 'COMPLETED' || campaign.status === 'EXPIRED'
                        ? 'This campaign is no longer accepting new direct support.'
                        : 'The recipient has not enabled contact/bank sharing consent or the campaign is not active.'}
                    </p>
                  </div>
                )}

                {isAuthenticated && !isOwner && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--red)', alignSelf: 'flex-start' }}
                    onClick={() => setShowReportModal(true)}
                  >
                    <Flag size={14} /> Report this campaign
                  </button>
                )}
              </div>
            </aside>
          </div>
        </div>

        {/* Lower Section: About + Disclaimer + Actions */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)',
            gap: 22,
            marginTop: 22,
          }}
        >
          <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h2 style={{ margin: '0 0 10px', fontSize: 19, color: 'var(--navy)' }}>About This Campaign</h2>
              <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                {campaign.description}
              </p>
            </div>

            {campaign.verified && (
              <div className="notice-amber">
                <ShieldCheck size={17} style={{ flexShrink: 0 }} />
                <span>This campaign has been admin-verified for authenticity.</span>
              </div>
            )}

            {/* Restricted docs visible only to Owner / Admin */}
            {privateDocs.length > 0 && (
              <div>
                <h3 style={{ margin: '8px 0 10px', fontSize: 15, color: 'var(--navy)' }}>
                  Restricted Verification Documents (Owner / Admin Only)
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {privateDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      className="btn btn-outline btn-sm btn-rect"
                      onClick={() => setViewingDoc(doc)}
                    >
                      <FileText size={14} /> {doc.docType}: {doc.fileName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="notice-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{campaign.directSupportDisclaimer}</span>
            </div>

            {canRecordSupport && (
              <button
                type="button"
                className="btn btn-navy btn-lg btn-rect btn-block"
                onClick={() => setShowAckModal(true)}
              >
                Record Support (Self-Reported)
              </button>
            )}

            {isOwner && (
              <Link to={`/recipient/campaigns/${campaign.id}/edit`} className="btn btn-orange btn-lg btn-rect btn-block">
                Manage / Edit My Campaign
              </Link>
            )}
          </div>
        </div>

        {/* Support Acknowledgements History (Donor PII Masked) */}
        <div className="card card-padded" style={{ marginTop: 22 }}>
          <div className="section-header" style={{ marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>
              Self-Reported Support History
            </h2>
            <span className="badge badge-muted">Donor PII Masked</span>
          </div>

          {acks.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              No self-reported support updates logged yet.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Entered By</th>
                    <th>Amount (INR)</th>
                    <th>Note</th>
                    <th>Status</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {acks.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.uniqueRef}</strong></td>
                      <td>{item.supporterLabel}</td>
                      <td><strong>{formatINR(item.amount)}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{item.acknowledgementNote || '—'}</td>
                      <td>
                        <span className={`badge ${item.verified ? 'badge-active' : 'badge-warning'}`}>
                          {item.verified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{timeAgo(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Record Support Modal */}
      {showAckModal && (
        <Modal title="Record Support (Self-Reported)" onClose={() => setShowAckModal(false)}>
          <div className="notice-info" style={{ marginBottom: 16 }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Use this form only <strong>after</strong> transferring directly to the recipient
              outside Parihara. Entries are marked <strong>Unverified</strong> and your personal
              identity stays masked.
            </span>
          </div>

          {ackMsg.text && (
            <div className={ackMsg.type === 'error' ? 'notice-error' : 'notice-green'} style={{ marginBottom: 14 }}>
              {ackMsg.text}
            </div>
          )}

          <form onSubmit={handleRecordSupport} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Amount Transferred (INR) <span className="req">*</span></label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="form-input"
                placeholder="e.g. 5000"
                value={ackForm.amount}
                onChange={(e) => setAckForm((f) => ({ ...f, amount: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Note (Optional)</label>
              <textarea
                rows={3}
                maxLength={500}
                className="form-textarea"
                placeholder="e.g. Transferred via direct bank transfer outside Parihara"
                value={ackForm.acknowledgementNote}
                onChange={(e) => setAckForm((f) => ({ ...f, acknowledgementNote: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setShowAckModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-navy btn-rect" disabled={ackSaving}>
                {ackSaving ? 'Saving...' : 'Submit Acknowledgement'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Report / Complaint Modal */}
      {showReportModal && (
        <Modal title="Report Suspicious Campaign" onClose={() => setShowReportModal(false)}>
          {reportMsg.text && (
            <div className={reportMsg.type === 'error' ? 'notice-error' : 'notice-green'} style={{ marginBottom: 14 }}>
              {reportMsg.text}
            </div>
          )}
          <form onSubmit={handleReport} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Reason <span className="req">*</span></label>
              <input
                className="form-input"
                maxLength={150}
                placeholder="e.g. Document verification concern"
                value={reportForm.reason}
                onChange={(e) => setReportForm((f) => ({ ...f, reason: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Details <span className="req">*</span></label>
              <textarea
                rows={4}
                maxLength={2000}
                className="form-textarea"
                placeholder="Describe why this campaign should be reviewed by Admin."
                value={reportForm.details}
                onChange={(e) => setReportForm((f) => ({ ...f, details: e.target.value }))}
                required
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setShowReportModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger btn-rect" disabled={reportSaving}>
                {reportSaving ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {viewingDoc && <PrivateDocViewerModal doc={viewingDoc} onClose={() => setViewingDoc(null)} />}
    </div>
  );
}
