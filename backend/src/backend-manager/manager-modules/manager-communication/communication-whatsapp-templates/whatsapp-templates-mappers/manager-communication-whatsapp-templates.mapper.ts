// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-templates (Rule 89).
// FLOW: repositories -> ManagerCommunicationWhatsappTemplatesMapper -> domain model

import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type { ManagerWhatsappTemplateRow } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

const TEMPLATE_TOKEN_RE = /\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/g;

export interface WhatsappPreviewVars {
  readonly studentName?: string;
  readonly amount?: string;
  readonly dueDate?: string;
  readonly planName?: string;
  readonly libraryName?: string;
}

/** Normalizes null/empty/whitespace category strings to 'GENERAL' for non-null manager DTO parity. */
export function normalizeWhatsappTemplateCategory(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return 'GENERAL';
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : 'GENERAL';
}

/** Extracts unique lowercase placeholder token names (e.g. name, amount, duedate, planname, libraryname). */
export function extractWhatsappTemplateTokens(body: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const match of body.matchAll(TEMPLATE_TOKEN_RE)) {
    const key = match[1]?.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    tokens.push(key);
  }
  return tokens;
}

/** Replaces supported single- and double-brace placeholders consistently for preview and test dispatch. */
export function renderWhatsappTemplatePreview(body: string, vars: WhatsappPreviewVars): string {
  return body
    .replaceAll(/\{\{\s*(?:student_?name|name)\s*\}\}|\{\s*(?:student_?name|name)\s*\}/gi, vars.studentName || '[Student Name]')
    .replaceAll(/\{\{\s*amount\s*\}\}|\{\s*amount\s*\}/gi, vars.amount || '[Amount]')
    .replaceAll(/\{\{\s*due_?date\s*\}\}|\{\s*due_?date\s*\}/gi, vars.dueDate || '[Due Date]')
    .replaceAll(/\{\{\s*plan_?name\s*\}\}|\{\s*plan_?name\s*\}/gi, vars.planName || '[Plan Name]')
    .replaceAll(/\{\{\s*library_?name\s*\}\}|\{\s*library_?name\s*\}/gi, vars.libraryName || '[Library Name]');
}

export class ManagerCommunicationWhatsappTemplatesMapper {
  static toDomain(row: ManagerWhatsappTemplateRow): ManagerWhatsappTemplateDomain {
    return {
      id: row.id,
      templateKey: row.templateKey,
      title: row.title,
      category: normalizeWhatsappTemplateCategory(row.category),
      icon: row.icon ?? null,
      body: row.body,
      triggerEvent: row.triggerEvent ?? null,
      dispatchMode: row.dispatchMode,
      placeholders: extractWhatsappTemplateTokens(row.body),
      revision: Number(row.revision ?? 0),
    };
  }

  static toEntity(domain: Partial<ManagerWhatsappTemplateDomain>): Record<string, unknown> {
    return {
      id: domain.id,
      template_key: domain.templateKey,
      title: domain.title,
      category: domain.category?.trim() || null,
      icon: domain.icon ?? null,
      body: domain.body,
      trigger_event: domain.triggerEvent ?? null,
      dispatch_mode: domain.dispatchMode,
      revision: domain.revision ?? 0,
    };
  }
}
