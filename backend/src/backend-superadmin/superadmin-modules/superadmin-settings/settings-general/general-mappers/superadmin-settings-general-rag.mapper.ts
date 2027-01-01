// RESPONSIBILITY: Sanitized RAG Markdown projection mapper for settings-general (never exposes bypass keys or PII phone).
// FLOW: SuperadminSettingsGeneralQueryController (?format=rag) -> mapGeneralSettingsToRagMarkdown

import type { SuperadminSettingsGeneralRecord } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-types/superadmin-settings-general-types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapGeneralSettingsToRagMarkdown(state: SuperadminSettingsGeneralRecord): {
  format: 'rag';
  markdown: string;
  data: SuperadminSettingsGeneralRecord;
} {
  const lines = [
    '# Superadmin General Settings',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Platform Name | ${sanitizeCell(state.generalConfig.platformName)} |`,
    `| Currency | ${sanitizeCell(state.generalConfig.currency)} |`,
    `| Timezone | ${sanitizeCell(state.generalConfig.timezone)} |`,
    `| Default Language | ${sanitizeCell(state.generalConfig.defaultLanguage)} |`,
    `| Maintenance Enabled | ${state.maintenance?.enabled ? 'true' : 'false'} |`,
    `| Email Provider | ${sanitizeCell(state.apiConfig?.emailProvider)} |`,
    `| SMS Provider | ${sanitizeCell(state.apiConfig?.smsProvider)} |`,
    `| Updated At | ${sanitizeCell(state.updatedAt)} |`,
  ];

  const sanitizedData: SuperadminSettingsGeneralRecord = {
    ...state,
    generalConfig: {
      ...state.generalConfig,
      supportEmail: state.generalConfig.supportEmail ? '[redacted]' : '',
      supportPhone: state.generalConfig.supportPhone ? '[redacted]' : '',
    },
    maintenance: state.maintenance
      ? {
          ...state.maintenance,
          emergencyBypassKey: state.maintenance.emergencyBypassKey ? '[redacted]' : '',
          whitelistedIps: state.maintenance.whitelistedIps ? '[redacted]' : '',
        }
      : state.maintenance,
  };

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: sanitizedData,
  };
}
