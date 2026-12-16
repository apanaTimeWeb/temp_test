import {
  KNOWN_VARIABLE_ALIASES,
  PREVIEW_SAMPLE_AMOUNT,
  STANDARD_VARIABLES,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesPreviewConstants';
import type {
  StudentSampleProfile,
  VariableDiagnostics,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

/** Inspects WhatsApp template variables and detects standard, aliased, or unknown tokens. */
export function analyzeVariables(body: string): VariableDiagnostics {
  const matches = body.match(/\{[^}]+\}/g) || [];
  const validTokens: string[] = [];
  const aliasTokens: { token: string; suggested: string }[] = [];
  const unknownTokens: string[] = [];

  for (const token of matches) {
    if ((STANDARD_VARIABLES as readonly string[]).includes(token)) {
      if (!validTokens.includes(token)) validTokens.push(token);
    } else if (KNOWN_VARIABLE_ALIASES[token]) {
      if (!aliasTokens.some((a) => a.token === token)) {
        aliasTokens.push({ token, suggested: KNOWN_VARIABLE_ALIASES[token] });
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

/** Substitutes a student preview profile into a WhatsApp template string. */
export function renderTemplatePreviewText(body: string, activeProfile: StudentSampleProfile): string {
  let result = body
    .replace(/{name}/g, activeProfile.name)
    .replace(/{amount}/g, activeProfile.amount)
    .replace(/{duedate}/g, activeProfile.duedate)
    .replace(/{planname}/g, activeProfile.planname)
    .replace(/{libraryname}/g, activeProfile.libraryname)
    .replace(/{phone}/g, activeProfile.phone)
    .replace(/{seat}/g, activeProfile.seat);

  Object.entries(KNOWN_VARIABLE_ALIASES).forEach(([alias, standard]) => {
    const standardKey = standard.replace(/[{}]/g, '') as keyof StudentSampleProfile;
    const val = activeProfile[standardKey];
    if (typeof val === 'string') {
      result = result.replaceAll(alias, val);
    }
  });

  return result;
}

/** Renders a template body using default preview placeholders. */
export function renderDefaultTemplatePreview(body: string): string {
  return body
    .replace(/{(?:name|student_name|student)}/g, 'Rahul Sharma')
    .replace(/{(?:amount|fee|fees)}/g, PREVIEW_SAMPLE_AMOUNT)
    .replace(/{(?:duedate|due_date|date)}/g, '15-Apr-2026')
    .replace(/{(?:planname|plan)}/g, 'Monthly Plan')
    .replace(/{(?:libraryname|branch)}/g, 'Library OS')
    .replace(/{(?:phone|mobile)}/g, '+91 98765 43210')
    .replace(/{(?:seat|seat_no)}/g, 'S-03');
}
