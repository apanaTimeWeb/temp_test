// RESPONSIBILITY: Formula-safe CSV export utility for security_overview threat events.
// FLOW: useSuperadminSecurityOverview -> exportThreatEventsCsv -> browser CSV download

import type { ThreatEvent } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewThreatEventsTable';

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
}

export function buildThreatEventsCsv(threatEvents: readonly ThreatEvent[]): string {
  return (
    'EventID,Timestamp,Event,Severity,OriginIP,Target,Status\n' +
    threatEvents
      .map((e) =>
        [e.id, e.timestamp, e.event, e.severity, e.originIp, e.targetUser, e.status]
          .map(escapeCsvCell)
          .join(','),
      )
      .join('\n')
  );
}
