export function formatPrice(value: number | undefined | null): string {
  if (typeof value !== 'number') return '—';
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: value % 1_000_000 === 0 ? 0 : 1 })}M`;
  }
  return `$${value.toLocaleString('en-US')}`;
}

export function formatFullPrice(value: number | undefined | null): string {
  if (typeof value !== 'number') return '—';
  return `$${value.toLocaleString('en-US')}`;
}

export function formatDate(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function timeAgo(iso: string | undefined | null): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

/** Derives a neighborhood/city label from a house address string. */
export function neighborhoodFromAddress(address: string | undefined | null): string {
  if (!address) return 'Unknown area';
  const parts = address.split(',').map((p) => p.trim());
  // "Beverly Hills, CA" -> "Beverly Hills"
  if (parts.length >= 2) return parts[0];
  return parts[0] || 'Unknown area';
}
