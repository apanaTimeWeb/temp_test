// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-templates (Rule 89).
// FLOW: repositories -> ManagerCommunicationWhatsappTemplatesMapper -> domain model

import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type { ManagerWhatsappTemplateRow } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

const TEMPLATE_TOKEN_RE = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}|\{\s*([a-zA-Z0-9_.]+)\s*\}/g;

const CANONICAL_TOKEN_SET = new Set([
  'name', 'student_name', 'studentname', 'student', 'name_of_student',
  'amount', 'fee', 'fee_amount', 'fees',
  'duedate', 'due_date', 'date', 'expiry', 'expiry_date', 'valid_till',
  'planname', 'plan_name', 'plan', 'membership_plan',
  'libraryname', 'library_name', 'branch', 'branch_name', 'library',
  'phone', 'mobile', 'contact', 'phone_number',
  'seat', 'seat_no', 'seat_number', 'cabin',
  'shift', 'smartid', 'smart_id', 'receipt', 'receipt_no', 'receipt_number',
  'url', 'link', 'days', 'time',
]);

export interface WhatsappPreviewVars {
  readonly studentName?: string;
  readonly amount?: string;
  readonly dueDate?: string;
  readonly planName?: string;
  readonly libraryName?: string;
  readonly seat?: string;
  readonly phone?: string;
  readonly shift?: string;
  readonly smartId?: string;
  readonly receipt?: string;
  readonly url?: string;
  readonly days?: string;
  readonly time?: string;
}

/** Normalizes null/empty/whitespace category strings to 'GENERAL' for non-null manager DTO parity. */
export function normalizeWhatsappTemplateCategory(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return 'GENERAL';
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : 'GENERAL';
}

/** Extracts unique lowercase placeholder token names strictly matching balanced {token} or {{token}} syntax. */
export function extractWhatsappTemplateTokens(body: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const match of body.matchAll(TEMPLATE_TOKEN_RE)) {
    const key = (match[1] ?? match[2])?.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    tokens.push(key);
  }
  return tokens;
}

/** Returns any unrecognized placeholder token names inside a template body. */
export function findUnknownWhatsappTemplateTokens(body: string): string[] {
  return extractWhatsappTemplateTokens(body).filter((token) => !CANONICAL_TOKEN_SET.has(token));
}

/** Replaces supported single- and double-brace placeholders consistently for preview and server-side test dispatch. */
export function renderWhatsappTemplatePreview(body: string, vars: WhatsappPreviewVars): string {
  const replaceToken = (names: string, fallback: string): string => fallback;
  const apply = (input: string, names: string, value: string | undefined, fallback: string): string =>
    input.replaceAll(
      new RegExp(`\\{\\{\\s*(?:${names})\\s*\\}\\}|\\{\\s*(?:${names})\\s*\\}`, 'gi'),
      value && value.length > 0 ? value : replaceToken(names, fallback),
    );
  let out = body;
  out = apply(out, 'student_?name|name_of_student|student|name', vars.studentName, '[Student Name]');
  out = apply(out, 'fee_?amount|amount|fees|fee', vars.amount, '[Amount]');
  out = apply(out, 'due_?date|expiry_?date|valid_?till|date', vars.dueDate, '[Due Date]');
  out = apply(out, 'membership_?plan|plan_?name|plan', vars.planName, '[Plan Name]');
  out = apply(out, 'library_?name|branch_?name|library|branch', vars.libraryName, '[Library Name]');
  out = apply(out, 'seat_?number|seat_?no|cabin|seat', vars.seat, '[Seat]');
  out = apply(out, 'phone_?number|phone|mobile|contact', vars.phone, '[Phone]');
  out = apply(out, 'shift', vars.shift, '[Shift]');
  out = apply(out, 'smart_?id', vars.smartId, '[Smart ID]');
  out = apply(out, 'receipt_?number|receipt_?no|receipt', vars.receipt, '[Receipt No]');
  out = apply(out, 'url|link', vars.url, '[URL]');
  out = apply(out, 'days', vars.days, '[Days]');
  out = apply(out, 'time', vars.time, '[Time]');
  return out;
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
