import {
  KNOWN_VARIABLE_ALIASES,
  PREVIEW_SAMPLE_AMOUNT,
  resolvePreviewLibraryName,
  STANDARD_VARIABLES,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesPreviewConstants';
import type {
  StudentSampleProfile,
  VariableDiagnostics,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

const BALANCED_TOKEN_RE = /\{\{\s*[a-zA-Z0-9_]+\s*\}\}|\{\s*[a-zA-Z0-9_]+\s*\}/g;

function normalizeTokenName(token: string): string {
  return `{${token.replace(/[{}]/g, '').trim().toLowerCase()}}`;
}

/** Inspects WhatsApp template variables using balanced {token} / {{token}} matching synced with backend. */
export function analyzeVariables(body: string): VariableDiagnostics {
  const matches = body.match(BALANCED_TOKEN_RE) || [];
  const validTokens: string[] = [];
  const aliasTokens: { token: string; suggested: string }[] = [];
  const unknownTokens: string[] = [];

  for (const token of matches) {
    const isDouble = token.startsWith('{{');
    const canonical = normalizeTokenName(token);
    if (!isDouble && (STANDARD_VARIABLES as readonly string[]).includes(token)) {
      if (!validTokens.includes(token)) validTokens.push(token);
    } else if (isDouble && (STANDARD_VARIABLES as readonly string[]).includes(canonical)) {
      if (!aliasTokens.some((a) => a.token === token)) aliasTokens.push({ token, suggested: canonical });
    } else if (KNOWN_VARIABLE_ALIASES[canonical]) {
      if (!aliasTokens.some((a) => a.token === token)) {
        aliasTokens.push({ token, suggested: KNOWN_VARIABLE_ALIASES[canonical] });
      }
    } else if (!unknownTokens.includes(token)) {
      unknownTokens.push(token);
    }
  }

  return {
    totalTokens: matches.length,
    validTokens,
    aliasTokens,
    unknownTokens,
    isAllValid: aliasTokens.length === 0 && unknownTokens.length === 0,
  };
}

/** Substitutes a student preview profile into single- or double-brace WhatsApp template tokens. */
export function renderTemplatePreviewText(body: string, activeProfile: StudentSampleProfile): string {
  return body.replace(BALANCED_TOKEN_RE, (token) => {
    const normalized = normalizeTokenName(token);
    const standard = (STANDARD_VARIABLES as readonly string[]).includes(normalized)
      ? normalized
      : KNOWN_VARIABLE_ALIASES[normalized];
    if (!standard) return token;
    const key = standard.slice(1, -1) as keyof StudentSampleProfile;
    const val = activeProfile[key];
    return typeof val === 'string' ? val : token;
  });
}

/** Renders a template body using the signed-in library/branch name and neutral placeholders (zero fake names/phones). */
export function renderDefaultTemplatePreview(body: string, libraryLabel?: string): string {
  return renderTemplatePreviewText(body, {
    id: 'default',
    label: 'Sample Student',
    badge: 'Sample',
    name: 'Sample Student',
    amount: PREVIEW_SAMPLE_AMOUNT,
    duedate: 'DD-MMM-YYYY',
    planname: 'Monthly Plan',
    libraryname: libraryLabel?.trim() || resolvePreviewLibraryName(),
    phone: '[Sample Mobile]',
    seat: 'Seat A-01',
  });
}
