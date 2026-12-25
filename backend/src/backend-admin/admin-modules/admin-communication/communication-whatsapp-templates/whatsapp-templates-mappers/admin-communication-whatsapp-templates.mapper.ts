// RESPONSIBILITY: Pure mapper transforming admin_whatsapp_templates rows to domain model and escaping LIKE wildcards.
// FLOW: repositories -> admin-communication-whatsapp-templates.mapper.ts -> domain model

import type {
  AdminCommunicationWhatsappTemplateDomain,
  AdminWhatsappDispatchModeType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type { AdminWhatsappTemplateSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

export type { AdminWhatsappTemplateSqlRow };

const TEMPLATE_TOKEN_RE = /\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}/g;

export function escapeWhatsappTemplateLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

/** Normalizes empty/whitespace category strings to null for consistent DB/API semantics. */
export function normalizeWhatsappTemplateCategory(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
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

export function mapAdminWhatsappTemplateRow(row: AdminWhatsappTemplateSqlRow): AdminCommunicationWhatsappTemplateDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    templateKey: row.template_key,
    title: row.title,
    category: normalizeWhatsappTemplateCategory(row.category),
    icon: row.icon,
    body: row.body,
    triggerEvent: row.trigger_event,
    dispatchMode: row.dispatch_mode as AdminWhatsappDispatchModeType,
    placeholders: extractWhatsappTemplateTokens(row.body),
    revision: Number(row.revision ?? 0),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
