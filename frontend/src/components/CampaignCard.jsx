import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { StatusBadge, VerifiedBadge, CategoryPill } from './Badges';
import { formatDate, formatINR, getCategoryFallbackImage, getProgressPercent } from '../utils/format';
import { getDocumentUrl } from '../api/client';

export function CampaignCard({ campaign, buttonVariant = 'orange', imageDocId = null }) {
  const pct = getProgressPercent(campaign.reportedReceivedAmount, campaign.targetAmount);
  const imgSrc = imageDocId
    ? getDocumentUrl(imageDocId)
    : getCategoryFallbackImage(campaign.categoryName);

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
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="campaign-card-amounts">
            <span>
              <strong>{formatINR(campaign.reportedReceivedAmount)}</strong> / {formatINR(campaign.targetAmount)}
            </span>
            <strong style={{ color: '#0f3a63' }}>{pct}%</strong>
          </div>
        </div>

        <div className="campaign-card-footer">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={14} /> {formatDate(campaign.deadline)}
          </span>
          <Link
            to={`/campaigns/${campaign.id}`}
            className={`btn btn-sm ${buttonVariant === 'navy' ? 'btn-navy btn-rect' : 'btn-orange'}`}
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
