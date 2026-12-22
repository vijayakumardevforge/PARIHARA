export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function timeAgo(isoStr) {
  if (!isoStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} day${day > 1 ? 's' : ''} ago`;
  return formatDate(isoStr);
}

export function getProgressPercent(received, target) {
  const r = Number(received || 0);
  const t = Number(target || 0);
  if (t <= 0) return 0;
  return Math.min(100, Math.round((r / t) * 100));
}

export function getCategoryFallbackImage(categoryName = '') {
  const name = categoryName.toLowerCase();
  if (name.includes('educat')) return '/images/campaign-education.jpg';
  if (name.includes('medic') || name.includes('health')) return '/images/campaign-medical.jpg';
  if (name.includes('disast') || name.includes('flood') || name.includes('relief') || name.includes('emerg')) {
    return '/images/campaign-disaster.jpg';
  }
  return '/images/campaign-education.jpg';
}

export function getInitials(name = 'U') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

function toLocalIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayLocalIso() {
  return toLocalIsoDate(new Date());
}

export function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toLocalIsoDate(d);
}

export function getDaysRemaining(deadlineStr) {
  if (!deadlineStr) return null;
  const end = new Date(`${deadlineStr}T23:59:59`);
  if (Number.isNaN(end.getTime())) return null;
  const diffMs = end.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export const STATUS_META = {
  DRAFT: { label: 'Draft', cls: 'badge-muted' },
  PENDING_REVIEW: { label: 'Pending Review', cls: 'badge-warning' },
  UNDER_REVIEW: { label: 'Under Review', cls: 'badge-category' },
  CHANGES_REQUESTED: { label: 'Changes Requested', cls: 'badge-warning' },
  APPROVED: { label: 'Approved', cls: 'badge-active' },
  ACTIVE: { label: 'Active', cls: 'badge-active' },
  COMPLETED: { label: 'Completed', cls: 'badge-forest' },
  EXPIRED: { label: 'Expired', cls: 'badge-muted' },
  REJECTED: { label: 'Rejected', cls: 'badge-danger' },
  SUSPENDED: { label: 'Suspended', cls: 'badge-suspended' },
  CANCELLED: { label: 'Cancelled', cls: 'badge-muted' },
};
