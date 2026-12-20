// RESPONSIBILITY: Pure deterministic formatters and BigInt minor-unit conversion helpers for dashboard-overview (no fake IPs/timestamps).
// FLOW: SuperadminDashboardOverviewService -> superadmin-dashboard-overview.service helpers

export function toIsoDateOnly(value?: string | Date | null): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export function toIsoTimestamp(value?: string | Date | null): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

export function minorUnitsToMajorWhole(minor: string | number | null | undefined): number {
  if (minor == null) return 0;
  const raw = String(minor).trim();
  const intPart = raw.split('.')[0];
  if (!/^-?\d+$/.test(intPart)) return 0;
  const value = BigInt(intPart);
  const abs = value < 0n ? -value : value;
  const rounded = (abs + 50n) / 100n;
  return Number(value < 0n ? -rounded : rounded);
}
