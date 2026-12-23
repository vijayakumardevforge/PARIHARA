import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, ExternalLink, Globe, Share2 } from 'lucide-react';
import { Modal } from './Modal';

export function ShareCampaignModal({ campaign, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!campaign) return null;

  const sharePath = campaign.uniqueRef ? `/share/${campaign.uniqueRef}` : `/campaigns/${campaign.id}`;
  const shareUrl = `${window.location.origin}${sharePath}`;
  const isPublicLive = ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status);

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: campaign.title,
        text: campaign.purpose || 'Support this verified campaign on Parihara',
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Modal title="Campaign Public Share Link" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Share <strong style={{ color: 'var(--forest)' }}>{campaign.title}</strong> with donors and supporters.
          Anyone who opens this link can view the campaign directly.
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 12px',
            background: 'var(--cream)',
            border: '1px solid var(--border)',
            borderRadius: 10,
          }}
        >
          <Globe size={16} color="var(--forest)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            readOnly
            value={shareUrl}
            onClick={(e) => e.currentTarget.select()}
            aria-label="Campaign public link"
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--forest)',
              outline: 'none',
              minWidth: 0,
            }}
          />
          <button
            type="button"
            className="btn btn-navy btn-sm btn-rect"
            onClick={handleCopy}
            style={{ flexShrink: 0 }}
          >
            {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        {!isPublicLive && (
          <div className="notice-amber" style={{ fontSize: 12.5 }}>
            This campaign is currently <strong>{campaign.status}</strong>. Visitors outside your account can view
            this public link once an Admin approves and activates the campaign.
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={sharePath} className="btn btn-orange btn-sm btn-rect" onClick={onClose}>
              <ExternalLink size={14} /> Open Campaign Link
            </Link>
            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button type="button" className="btn btn-outline btn-sm btn-rect" onClick={handleNativeShare}>
                <Share2 size={14} /> Share Device
              </button>
            )}
          </div>
          <button type="button" className="btn btn-outline btn-sm btn-rect" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
