// RESPONSIBILITY: Sanitized RAG Markdown projection mapper for settings-library-configuration (omits base64 blobs & masks UPI ID).
// FLOW: SuperadminSettingsLibraryConfigurationQueryController (?format=rag) -> mapLibraryConfigToRagMarkdown

import type { SuperadminLibraryConfigurationDefaultsRecord } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-types/superadmin-settings-library-configuration-types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function maskUpi(upiId: string): string {
  const parts = upiId.split('@');
  if (parts.length !== 2) return upiId ? '[masked]' : 'none';
  return `${parts[0].slice(0, 2)}***@${parts[1]}`;
}

export function mapLibraryConfigToRagMarkdown(
  defaults: SuperadminLibraryConfigurationDefaultsRecord,
): {
  format: 'rag';
  markdown: string;
  data: SuperadminLibraryConfigurationDefaultsRecord;
} {
  const lines = [
    '# Superadmin Library Configuration Defaults',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| App Name | ${sanitizeCell(defaults.appName)} |`,
    `| Library Name | ${sanitizeCell(defaults.libraryName)} |`,
    `| Timezone | ${sanitizeCell(defaults.libraryTimezone)} |`,
    `| Currency | ${sanitizeCell(defaults.libraryCurrency)} |`,
    `| Grace Period (days) | ${sanitizeCell(defaults.gracePeriod)} |`,
    `| Penalty Per Day | ${sanitizeCell(defaults.penaltyPerDay)} |`,
    `| UPI ID | ${maskUpi(sanitizeCell(defaults.upiId))} |`,
    `| Has Logo | ${defaults.logoUrl ? 'true' : 'false'} |`,
    `| Has UPI QR | ${defaults.upiQrUrl ? 'true' : 'false'} |`,
    `| Notification Channel | ${sanitizeCell(defaults.notificationChannel ?? 'EMAIL')} |`,
    `| Updated At | ${sanitizeCell(defaults.updatedAt)} |`,
  ];

  const sanitizeImageUrl = (url: string | null | undefined): string | null =>
    typeof url === 'string' && url.startsWith('data:') ? '[omitted-data-url]' : (url ?? null);

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: {
      ...defaults,
      upiId: maskUpi(sanitizeCell(defaults.upiId)),
      logoUrl: sanitizeImageUrl(defaults.logoUrl),
      upiQrUrl: sanitizeImageUrl(defaults.upiQrUrl),
    },
  };
}
