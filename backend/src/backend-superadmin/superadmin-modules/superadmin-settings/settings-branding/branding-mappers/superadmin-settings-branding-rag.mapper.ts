// RESPONSIBILITY: Sanitized RAG Markdown projection mapper for settings-branding (omits raw base64 logo blob).
// FLOW: SuperadminSettingsBrandingQueryController (?format=rag) -> mapBrandingToRagMarkdown

import type { SuperadminSettingsBrandingRecord } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-types/superadmin-settings-branding-types.js';

function sanitizeCell(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapBrandingToRagMarkdown(state: SuperadminSettingsBrandingRecord): {
  format: 'rag';
  markdown: string;
  data: SuperadminSettingsBrandingRecord;
} {
  const lines = [
    '# Superadmin Branding Settings',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Library Name | ${sanitizeCell(state.libraryName)} |`,
    `| Tagline | ${sanitizeCell(state.tagline)} |`,
    `| Primary Color | ${sanitizeCell(state.primaryColor)} |`,
    `| Accent Color | ${sanitizeCell(state.accentColor)} |`,
    `| Has Logo | ${state.logoUrl ? 'true' : 'false'} |`,
    `| Logo File Name | ${sanitizeCell(state.logoFileName ?? 'none')} |`,
    `| Updated At | ${sanitizeCell(state.updatedAt)} |`,
  ];

  return {
    format: 'rag',
    markdown: lines.join('\n'),
    data: {
      ...state,
      logoUrl:
        typeof state.logoUrl === 'string' && state.logoUrl.startsWith('data:')
          ? '[omitted-data-url]'
          : (state.logoUrl ?? null),
    },
  };
}
