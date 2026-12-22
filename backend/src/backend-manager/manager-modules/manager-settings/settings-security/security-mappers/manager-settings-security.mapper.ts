// RESPONSIBILITY: Pure device/date formatting helpers and mappers for manager-settings-security (Rule 89).
// FLOW: repositories -> manager-settings-security.mapper.ts -> domain objects

export function inferSecurityDeviceType(device: string | null, browser: string | null): 'desktop' | 'mobile' | 'tablet' {
  const combined = `${device ?? ''} ${browser ?? ''}`.toLowerCase();
  if (combined.includes('ipad') || combined.includes('tablet')) return 'tablet';
  if (combined.includes('mobile') || combined.includes('android') || combined.includes('iphone')) return 'mobile';
  return 'desktop';
}

export function inferSecurityOsLabel(device: string | null, browser: string | null): string {
  const combined = `${device ?? ''} ${browser ?? ''}`.toLowerCase();
  if (combined.includes('windows')) return 'Windows';
  if (combined.includes('mac') || combined.includes('ios')) return 'macOS / iOS';
  if (combined.includes('android')) return 'Android';
  if (combined.includes('linux')) return 'Linux';
  return 'Web Client';
}

export function formatSecurityDateLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatSecurityDateTimeLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function extractSecurityReturningRows<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) {
    return Array.isArray(raw[0]) ? (raw[0] as T[]) : (raw as T[]);
  }
  return [];
}
