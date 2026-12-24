// RESPONSIBILITY: Sanitized, IP-masked RAG Markdown projection mapper for security-threats.
// FLOW: SuperadminSecurityThreatsQueryController (?format=rag) -> mapSecurityThreatsToRagMarkdown

import type { SecurityThreatsListResult } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function maskIp(ip: string): string {
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.x.x` : '[masked-ip]';
  }
  if (ip.includes(':')) {
    const segs = ip.split(':').filter(Boolean);
    return segs.length > 0 ? `${segs[0]}:****` : '[masked-ip]';
  }
  return '[masked-ip]';
}

export function mapSecurityThreatsToRagMarkdown(result: SecurityThreatsListResult): {
  format: 'rag';
  markdown: string;
  data: SecurityThreatsListResult;
} {
  const lines = [
    '# Superadmin Security Threats',
    '',
    `Total: ${result.counts.total} | Open: ${result.counts.openCount} | Mitigated: ${result.counts.mitigatedCount} | High/Critical: ${result.counts.criticalCount}`,
    '',
    '| ID | Severity | Status | Source IP | Description |',
    '| --- | --- | --- | --- | --- |',
    ...result.items.map(
      (item) =>
        `| ${sanitizeCell(item.id)} | ${sanitizeCell(item.severity)} | ${sanitizeCell(item.status)} | ${maskIp(sanitizeCell(item.sourceIp))} | ${sanitizeCell(item.description)} |`,
    ),
  ];

  const maskedItems = result.items.map((item) => ({
    ...item,
    sourceIp: maskIp(sanitizeCell(item.sourceIp)),
    targetEmail: item.targetEmail ? '[redacted]' : null,
  }));

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: {
      ...result,
      items: maskedItems,
    },
  };
}
