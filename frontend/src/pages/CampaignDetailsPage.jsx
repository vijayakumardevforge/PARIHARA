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
  Share2,
  Globe,
  AlertTriangle,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { StatusBadge, VerifiedBadge, CategoryPill } from '../components/Badges';
import { Modal, PrivateDocViewerModal } from '../components/Modal';
import { ShareCampaignModal } from '../components/ShareCampaignModal';
import { useAuth } from '../context/AuthContext';
import { campaignApi } from '../api/services';
import { fetchDocumentBlobUrl, getApiError, getDocumentUrl, getSharedUpiQrUrl } from '../api/client';
import {
  formatDate,
  formatINR,
  getCategoryFallbackImage,
  getProgressPercent,
  timeAgo,
} from '../utils/format';

export function CampaignDetailsPage() {
  const { id, ref } = useParams();
  const { isAuthenticated, user, hasRole, primaryDashboardPath } = useAuth();

  const [campaign, setCampaign] = useState(null);
  const [acks, setAcks] = useState([]);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [authImgUrls, setAuthImgUrls] = useState({});
  const [upiQrBlobUrl, setUpiQrBlobUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  // Modals
  const [showAckModal, setShowAckModal] = useState(false);
  const [ackForm, setAckForm] = useState({ amount: '', acknowledgementNote: '', confirmedTransfer: false });
  const [ackMsg, setAckMsg] = useState({ type: '', text: '' });
  const [ackSaving, setAckSaving] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState({ type: '', text: '' });

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: '', details: '' });
  const [reportMsg, setReportMsg] = useState({ type: '', text: '' });
  const [reportSaving, setReportSaving] = useState(false);

  const [viewingDoc, setViewingDoc] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [publicShareSaving, setPublicShareSaving] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentErr, setConsentErr] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const detail = ref ? await campaignApi.getByShareRef(ref) : await campaignApi.getById(id);
      const ackList = await campaignApi.listAcknowledgements(detail.id).catch(() => []);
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
  }, [id, ref, isAuthenticated]);

  useEffect(() => {
    if (!campaign || !isAuthenticated) {
      setAuthImgUrls({});
      return;
    }
    const isPublicStatus = ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status);
    const imgs = (campaign.documents || []).filter((d) => d.docType === 'IMAGE');
    if (isPublicStatus || imgs.length === 0) {
      setAuthImgUrls({});
      return;
    }
    let mounted = true;
    const createdUrls = [];
    Promise.all(
      imgs.slice(0, 4).map(async (img) => {
        try {
          const { url } = await fetchDocumentBlobUrl(img.id);
          createdUrls.push(url);
          return [img.id, url];
        } catch {
          return null;
        }
      })
    ).then((pairs) => {
      if (!mounted) {
        createdUrls.forEach((u) => URL.revokeObjectURL(u));
        return;
      }
      const next = {};
      pairs.filter(Boolean).forEach(([docId, url]) => {
        next[docId] = url;
      });
      setAuthImgUrls(next);
    });
    return () => {
      mounted = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [campaign, isAuthenticated]);

  useEffect(() => {
    const qrDocId = campaign?.directSupportDetails?.upiQrDocId;
    if (!qrDocId) {
      setUpiQrBlobUrl('');
      return;
    }
    if (!isAuthenticated) {
      setUpiQrBlobUrl(ref ? getSharedUpiQrUrl(ref) : '');
      return;
    }
    let mounted = true;
    let created = '';
    fetchDocumentBlobUrl(qrDocId)
      .then(({ url }) => {
        created = url;
        if (mounted) setUpiQrBlobUrl(url);
        else URL.revokeObjectURL(url);
      })
      .catch(() => {
        if (mounted) setUpiQrBlobUrl('');
      });
    return () => {
      mounted = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [campaign?.directSupportDetails?.upiQrDocId, isAuthenticated, ref]);

  const handleCopy = (label, value) => {
    navigator.clipboard?.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(''), 1800);
  };

  const handleRecordSupport = async (e) => {
    e.preventDefault();
    setAckMsg({ type: '', text: '' });
    if (!ackForm.confirmedTransfer) {
      setAckMsg({ type: 'error', text: 'Please confirm that you already transferred this amount outside Parihara.' });
      return;
    }
    if (!ackForm.amount || Number(ackForm.amount) <= 0) {
      setAckMsg({ type: 'error', text: 'Enter an amount greater than 0.' });
      return;
    }
    const activeCampaignId = campaign?.id || id;
    setAckSaving(true);
    try {
      await campaignApi.recordAcknowledgement(activeCampaignId, {
        amount: Number(ackForm.amount),
        acknowledgementNote: ackForm.acknowledgementNote.trim() || undefined,
      });
      setAckMsg({
        type: 'success',
        text: 'Support claim submitted! The recipient will verify your transfer in their bank account.',
      });
      setAckForm({ amount: '', acknowledgementNote: '', confirmedTransfer: false });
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

  const handleToggleConsent = async (nextConsent) => {
    const activeCampaignId = campaign?.id || id;
    setConsentErr('');
    setConsentSaving(true);
    try {
      await campaignApi.updateConsent(activeCampaignId, nextConsent);
      await loadData();
    } catch (err) {
      setConsentErr(getApiError(err, 'Unable to update sharing consent. Ensure contact and bank/UPI details are complete.'));
    } finally {
      setConsentSaving(false);
    }
  };

  const handleTogglePublicShare = async (nextPublicShare) => {
    const activeCampaignId = campaign?.id || id;
    setPublicShareSaving(true);
    try {
      await campaignApi.updatePublicShare(activeCampaignId, nextPublicShare);
      await loadData();
    } catch (err) {
      setConsentErr(getApiError(err, 'Unable to update public share link setting.'));
    } finally {
      setPublicShareSaving(false);
    }
  };

  const handleVerifyClaimInline = async (item, confirmReceived) => {
    const promptMsg = confirmReceived
      ? `Confirm receiving ${formatINR(item.amount)} (${item.uniqueRef}) in your bank account?`
      : `Reject & remove unverified claim ${item.uniqueRef} (${formatINR(item.amount)}) as not received?`;
    if (!window.confirm(promptMsg)) return;
    setClaimFeedback({ type: '', text: '' });
    try {
      const res = await campaignApi.verifyAcknowledgement(campaign?.id || id, item.id, confirmReceived);
      setClaimFeedback({ type: 'success', text: res.message });
      loadData();
    } catch (err) {
      setClaimFeedback({ type: 'error', text: getApiError(err) });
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
      await campaignApi.submitComplaint(campaign?.id || id, {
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
            <Link to={isAuthenticated ? primaryDashboardPath() : '/'} className="btn btn-navy">
              <ArrowLeft size={16} /> {isAuthenticated ? 'Back to Dashboard' : 'Back to Campaigns'}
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
    isAuthenticated &&
    hasRole('DONOR') &&
    !isOwner &&
    campaign.status === 'ACTIVE' &&
    campaign.verified &&
    Boolean(campaign.directSupportDetails);

  const resolveCampaignImgSrc = (imgDoc) => {
    if (!imgDoc) return getCategoryFallbackImage(campaign.categoryName);
    if (authImgUrls[imgDoc.id]) return authImgUrls[imgDoc.id];
    const isPublicStatus = ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status);
    return isPublicStatus ? getDocumentUrl(imgDoc.id) : getCategoryFallbackImage(campaign.categoryName);
  };

  const heroImgSrc =
    publicImages[activeImgIdx]
      ? resolveCampaignImgSrc(publicImages[activeImgIdx])
      : getCategoryFallbackImage(campaign.categoryName);

  const support = campaign.directSupportDetails;

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
      <Navbar minimal />

      <div className="container" style={{ paddingTop: 22 }}>
        <Link
          to={isAuthenticated ? primaryDashboardPath() : '/'}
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
          <ArrowLeft size={16} /> {isAuthenticated ? 'Back to Dashboard' : 'Back to Campaigns'}
        </Link>

        {/* Balanced 2-Column Layout: Left Main Stack (Hero + About + History) | Right Sidebar (Recipient Info + Actions) */}
        <div className="detail-layout">
          <div className="detail-main-col">
            {/* Hero Summary Card */}
            <div className="card card-padded">
              <div className="detail-hero-grid">
                {/* Left: Image & Thumbnails */}
                <div>
              <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', height: 260, background: 'var(--sage-soft)', border: '1px solid var(--border)' }}>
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
                <div className="detail-thumbs-grid">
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
                        src={resolveCampaignImgSrc(img)}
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
                <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700, color: 'var(--forest)', letterSpacing: '-0.02em' }}>
                  {campaign.title}
                </h1>
                <p style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>
                  {campaign.purpose}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <CategoryPill name={campaign.categoryName} />
                <StatusBadge status={campaign.status} />
                {campaign.verified && (
                  <span className="badge badge-muted">
                    <ShieldCheck size={12} /> Admin Verified
                  </span>
                )}
                {campaign.publicShareEnabled && (['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status) || isOwner || hasRole('ADMIN')) && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-rect"
                    onClick={() => setShowShareModal(true)}
                  >
                    <Share2 size={14} /> Share Public Link
                  </button>
                )}
                {isOwner && !['REJECTED', 'CANCELLED'].includes(campaign.status) && !campaign.publicShareEnabled && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-rect"
                    disabled={publicShareSaving}
                    onClick={() => handleTogglePublicShare(true)}
                  >
                    <Globe size={14} /> {publicShareSaving ? 'Adding...' : 'Add Public Link'}
                  </button>
                )}
              </div>

              <div className="kpi-mini-row">
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: 'var(--sage-soft)', color: 'var(--forest)' }}
                  >
                    <IndianRupee size={16} />
                  </div>
                  <div className="kpi-mini-val">{formatINR(campaign.targetAmount)}</div>
                  <div className="kpi-mini-lbl">Target Amount</div>
                </div>
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: 'var(--green-soft)', color: 'var(--green)' }}
                  >
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="kpi-mini-val">{formatINR(campaign.reportedReceivedAmount)}</div>
                  <div className="kpi-mini-lbl">Received (Reported)</div>
                </div>
                <div className="kpi-mini">
                  <div
                    className="kpi-icon"
                    style={{ width: 32, height: 32, margin: '0 auto', background: 'var(--orange-soft)', color: 'var(--orange)' }}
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

              {canRecordSupport && (
                <div
                  style={{
                    marginTop: 4,
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: 'var(--cream)',
                    border: '1px solid var(--border)',
                    borderLeft: '4px solid var(--orange)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 210 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--forest)', marginBottom: 2 }}>
                      Ready to Support Directly?
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      Transfer externally via the Recipient&apos;s bank or UPI details on the right, then log your transfer note.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-orange btn-rect"
                    style={{ fontWeight: 700, flexShrink: 0 }}
                    onClick={() => setShowAckModal(true)}
                  >
                    <CheckCircle2 size={16} /> I Sent Money — Log Support Claim
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

            {/* About This Campaign */}
            <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h2 className="section-title section-title-accent" style={{ margin: '0 0 12px', fontSize: 19 }}>
                  About This Campaign
                </h2>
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

            {/* Support Acknowledgements History (Donor PII Masked) */}
            <div className="card card-padded">
              <div className="section-header" style={{ marginBottom: 12 }}>
                <h2 className="section-title section-title-accent" style={{ margin: 0, fontSize: 18 }}>
                  Self-Reported Support History
                </h2>
                <span className="badge badge-muted">
                  {isOwner ? 'Sender Name Shown · Email/Phone Protected' : 'Donor PII Masked'}
                </span>
              </div>

              {claimFeedback.text && (
                <div className={claimFeedback.type === 'error' ? 'notice-error' : 'notice-green'} style={{ marginBottom: 14 }}>
                  {claimFeedback.text}
                </div>
              )}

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
                        {isOwner && campaign.status === 'ACTIVE' && <th>Recipient Action</th>}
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
                          {isOwner && campaign.status === 'ACTIVE' && (
                            <td>
                              {item.enteredByRole === 'DONOR' && !item.verified ? (
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn btn-success btn-sm btn-rect"
                                    onClick={() => handleVerifyClaimInline(item, true)}
                                  >
                                    Confirm Received
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm btn-rect"
                                    onClick={() => handleVerifyClaimInline(item, false)}
                                  >
                                    Not Received
                                  </button>
                                </div>
                              ) : item.verified ? (
                                <span style={{ fontSize: 12, color: 'var(--green-dark)', fontWeight: 600 }}>Verified</span>
                              ) : (
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Triple-Gated Recipient Info + Disclaimer + Support Actions */}
          <aside className="detail-sidebar-right">
            <div className="card card-padded" style={{ padding: 18, background: 'var(--cream)', display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                          {copied === 'phone' ? <CheckCircle2 size={13} color="var(--green)" /> : <Copy size={13} />}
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
                          {copied === 'email' ? <CheckCircle2 size={13} color="var(--green)" /> : <Copy size={13} />}
                        </button>
                      </div>
                    )}

                    {(support.bankAccountNumber || support.bankIfsc || support.bankName || support.bankAccountHolder) && (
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
                              {copied === 'acc' ? <CheckCircle2 size={12} color="var(--green)" /> : <Copy size={12} />}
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
                              {copied === 'ifsc' ? <CheckCircle2 size={12} color="var(--green)" /> : <Copy size={12} />}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {(support.upiId || support.upiQrDocId) && (
                      <div
                        style={{
                          background: '#fff',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          padding: 12,
                          fontSize: 12.5,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ fontWeight: 700, color: 'var(--navy)' }}>
                          Optional UPI Info (Off-Platform Only)
                        </div>
                        {support.upiId && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ wordBreak: 'break-all' }}>
                              UPI ID: <strong>{support.upiId}</strong>
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 5px', flexShrink: 0 }}
                              onClick={() => handleCopy('upi', support.upiId)}
                            >
                              {copied === 'upi' ? <CheckCircle2 size={12} color="var(--green)" /> : <Copy size={12} />}
                            </button>
                          </div>
                        )}
                        {upiQrBlobUrl && (
                          <div style={{ textAlign: 'center', paddingTop: 4 }}>
                            <img
                              src={upiQrBlobUrl}
                              alt="Recipient UPI QR Code"
                              style={{
                                width: 170,
                                height: 170,
                                objectFit: 'contain',
                                margin: '0 auto',
                                borderRadius: 10,
                                border: '1px solid var(--border)',
                                background: '#fff',
                                padding: 6,
                              }}
                            />
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                              Static QR only — scan in your external app. Parihara does not process payments.
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="notice-green">
                      <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>Contact &amp; bank details are shared per the recipient&apos;s explicit consent.</span>
                    </div>

                    <div className="notice-amber">
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>
                        <strong>Warning — Do Not Misuse Details:</strong> Contact, bank, and UPI details are
                        shared strictly for direct support toward this campaign only. Misusing, spamming,
                        harvesting, or redistributing these details is strictly prohibited.
                      </span>
                    </div>

                    {isOwner && ['APPROVED', 'ACTIVE'].includes(campaign.status) && (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm btn-block btn-rect"
                          disabled={consentSaving}
                          onClick={() => handleToggleConsent(false)}
                        >
                          {consentSaving ? 'Updating...' : 'Hide Contact & Bank Details'}
                        </button>
                        {consentErr && <div className="notice-error">{consentErr}</div>}
                      </>
                    )}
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
                    {isOwner && ['APPROVED', 'ACTIVE'].includes(campaign.status) && !campaign.consentShareDetails && (
                      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm btn-block btn-rect"
                          disabled={consentSaving}
                          onClick={() => handleToggleConsent(true)}
                        >
                          {consentSaving ? 'Enabling...' : 'Enable Sharing Consent'}
                        </button>
                        {consentErr && <div className="notice-error">{consentErr}</div>}
                      </div>
                    )}
                  </div>
                )}

                {isAuthenticated && !isOwner && ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status) && (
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

            {isAuthenticated &&
              hasRole('DONOR') &&
              !isOwner &&
              campaign.status === 'ACTIVE' &&
              !campaign.directSupportDetails && (
                <div className="notice-amber">
                  <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Contact, bank, and UPI details are not shared by the recipient right now, so support
                    claims cannot be logged.
                  </span>
                </div>
              )}

            {isAuthenticated && !isOwner && !hasRole('DONOR') && !hasRole('ADMIN') && campaign.status === 'ACTIVE' && (
              <div className="notice-amber">
                <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Your account currently does not have the <strong>Donor</strong> role enabled.{' '}
                  <Link to="/settings" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                    Enable Donor role in Profile &amp; Roles
                  </Link>{' '}
                  to record an off-platform support acknowledgement.
                </span>
              </div>
            )}

            {!isAuthenticated && ref && support && (
              <div className="notice-info">
                <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Viewing via a public campaign share link. Want to record your transfer acknowledgement on
                  Parihara?{' '}
                  <Link to="/login" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                    Login or Register as a Donor
                  </Link>
                  .
                </span>
              </div>
            )}

            {isOwner && (
              <Link to={`/recipient/campaigns/${campaign.id}/edit`} className="btn btn-orange btn-lg btn-rect btn-block">
                Manage / Edit My Campaign
              </Link>
            )}

            <div className="notice-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{campaign.directSupportDisclaimer}</span>
            </div>
          </aside>
        </div>
      </div>

      {/* Record Support Modal */}
      {showAckModal && (
        <Modal title="Log Off-Platform Support Claim" onClose={() => setShowAckModal(false)}>
          <div className="notice-info" style={{ marginBottom: 16 }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Submit this form <strong>only after</strong> transferring money externally using the
              Recipient&apos;s bank/contact details. Your entry stays <strong>Unverified</strong> until
              the Recipient checks their bank and confirms receipt.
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
              <label className="form-label">Transfer Reference / Note (Recommended for verification)</label>
              <textarea
                rows={3}
                maxLength={500}
                className="form-textarea"
                placeholder="e.g. Sent via NEFT/IMPS — UTR ref 44192011"
                value={ackForm.acknowledgementNote}
                onChange={(e) => setAckForm((f) => ({ ...f, acknowledgementNote: e.target.value }))}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', color: 'var(--text)' }}>
              <input
                type="checkbox"
                checked={ackForm.confirmedTransfer}
                onChange={(e) => setAckForm((f) => ({ ...f, confirmedTransfer: e.target.checked }))}
                style={{ marginTop: 3 }}
              />
              <span>
                I confirm that I already transferred this amount directly to the Recipient outside Parihara.
              </span>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setShowAckModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-navy btn-rect" disabled={ackSaving}>
                {ackSaving ? 'Saving...' : 'Submit Support Claim'}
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

      {showShareModal && <ShareCampaignModal campaign={campaign} onClose={() => setShowShareModal(false)} />}
      {viewingDoc && <PrivateDocViewerModal doc={viewingDoc} onClose={() => setViewingDoc(null)} />}
    </div>
  );
}
