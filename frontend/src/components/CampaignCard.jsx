import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Share2, Users } from 'lucide-react';
import { StatusBadge, VerifiedBadge, CategoryPill } from './Badges';
import { ShareCampaignModal } from './ShareCampaignModal';
import {
  formatDate,
  formatINR,
  getCategoryFallbackImage,
  getDaysRemaining,
  getProgressPercent,
} from '../utils/format';
import { getDocumentUrl } from '../api/client';

export function CampaignCard({ campaign, buttonVariant = 'orange', imageDocId = null }) {
  const [showShareModal, setShowShareModal] = useState(false);
  const canSharePublicly = Boolean(campaign.publicShareEnabled) && ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(campaign.status);
  const pct = getProgressPercent(campaign.reportedReceivedAmount, campaign.targetAmount);
  const resolvedImageId = imageDocId ?? campaign.imageDocId ?? null;
  const imgSrc = resolvedImageId
    ? getDocumentUrl(resolvedImageId)
    : getCategoryFallbackImage(campaign.categoryName);

  const daysLeft = getDaysRemaining(campaign.deadline);
  const deadlineLabel =
    daysLeft === null
      ? formatDate(campaign.deadline)
      : daysLeft > 1
        ? `${daysLeft} Days Left`
        : daysLeft === 1
          ? '1 Day Left'
          : daysLeft === 0
            ? 'Ends Today'
            : formatDate(campaign.deadline);

  return (
    <article className="campaign-card">
      <div className="campaign-card-media">
        <img
          src={imgSrc}
          alt={campaign.title}
          onError={(e) => {
            e.currentTarget.src = getCategoryFallbackImage(campaign.categoryName);
          }}
        />
        {campaign.verified && (
          <div className="campaign-card-badge">
            <VerifiedBadge />
          </div>
        )}
      </div>

      <div className="campaign-card-body">
        <div className="campaign-card-pills">
          <CategoryPill name={campaign.categoryName} />
          <StatusBadge status={campaign.status} />
        </div>

        <h3 className="campaign-card-title">{campaign.title}</h3>
        <p className="campaign-card-purpose">{campaign.purpose}</p>

        <div className="campaign-card-progress">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="progress-track" style={{ flex: 1 }}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <strong style={{ color: 'var(--forest)', fontSize: 12.5 }}>{pct}%</strong>
          </div>
          <div className="campaign-card-amounts">
            <span>
              <strong>{formatINR(campaign.reportedReceivedAmount)}</strong> / {formatINR(campaign.targetAmount)}
            </span>
          </div>
        </div>

        <div className="campaign-card-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Calendar size={13} /> {deadlineLabel}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Users size={13} /> {campaign.supporterCount ?? 0}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {canSharePublicly && (
              <button
                type="button"
                className="btn btn-outline btn-sm btn-rect"
                title="Generate & share public campaign link"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 size={13} /> Share
              </button>
            )}
            <Link
              to={`/campaigns/${campaign.id}`}
              className={`btn btn-sm btn-rect ${buttonVariant === 'navy' ? 'btn-navy' : 'btn-orange'}`}
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
      {showShareModal && <ShareCampaignModal campaign={campaign} onClose={() => setShowShareModal(false)} />}
    </article>
  );
}
