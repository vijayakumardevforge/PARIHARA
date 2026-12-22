import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { STATUS_META } from '../utils/format';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, cls: 'badge-muted' };
  return <span className={`badge ${meta.cls}`}>{meta.label}</span>;
}

export function VerifiedBadge() {
  return (
    <span className="badge badge-verified">
      <CheckCircle2 size={12} /> Verified
    </span>
  );
}

export function CategoryPill({ name }) {
  return <span className="badge badge-category">{name || 'General'}</span>;
}
