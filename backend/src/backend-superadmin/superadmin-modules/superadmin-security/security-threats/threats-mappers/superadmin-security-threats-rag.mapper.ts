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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function scrubThreatIds<T extends Record<string, unknown>>(obj: T, index: number): T {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === 'id') {
      clean[key] = `threat-${index + 1}`;
      continue;
    }
    if (key === 'sourceIp') {
      clean[key] = maskIp(sanitizeCell(value));
      continue;
    }
    if (key === 'targetEmail') {
      clean[key] = value ? '[redacted]' : null;
      continue;
    }
    if (/(id|by)$/i.test(key) && typeof value === 'string' && UUID_RE.test(value)) {
      clean[key] = '[redacted-id]';
      continue;
    }
    if (typeof value === 'string' && UUID_RE.test(value)) {
      clean[key] = '[redacted-id]';
      continue;
    }
    clean[key] = value;
  }
  return clean as T;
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
      (item, i) =>
        `| threat-${i + 1} | ${sanitizeCell(item.severity)} | ${sanitizeCell(item.status)} | ${maskIp(sanitizeCell(item.sourceIp))} | ${sanitizeCell(item.description)} |`,
    ),
  ];

  const maskedItems = result.items.map((item, i) =>
    scrubThreatIds(item as unknown as Record<string, unknown>, i) as unknown as (typeof result.items)[number],
  );

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: {
      ...result,
      items: maskedItems,
    },
  };
}
