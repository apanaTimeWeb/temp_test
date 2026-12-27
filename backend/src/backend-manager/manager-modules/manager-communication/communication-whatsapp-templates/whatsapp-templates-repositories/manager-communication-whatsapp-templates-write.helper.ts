// RESPONSIBILITY: Pure placeholder token validation and server-side preview rendering helpers for WhatsApp templates.
// FLOW: ManagerCommunicationWhatsappTemplatesRepository -> write.helper.ts -> PostgreSQL

import {
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import {
  extractWhatsappTemplateTokens,
  findUnknownWhatsappTemplateTokens,
  renderWhatsappTemplatePreview,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates.mapper.js';
import { maskPhoneForAudit } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-audit.helper.js';

import type { EntityManager } from 'typeorm';

/**
 * Validates balanced braces, rejects unknown tokens, and ensures existing required placeholders are preserved.
 */
export function validateTemplateBodyPlaceholders(currentBody: string | null | undefined, nextBodyRaw: string): void {
  const nextBody = String(nextBodyRaw ?? '');
  const strippedPairs = nextBody.replaceAll(/\{\{[a-zA-Z0-9_.]+\}\}/g, '').replaceAll(/\{[a-zA-Z0-9_.]+\}/g, '');
  if (strippedPairs.includes('{') || strippedPairs.includes('}')) {
    throw new ManagerCommunicationWhatsappTemplatesValidationException('Template contains malformed or unclosed placeholder braces');
  }
  const existingAllowedTokens = new Set(currentBody ? extractWhatsappTemplateTokens(currentBody) : []);
  const unknownTokens = findUnknownWhatsappTemplateTokens(nextBody).filter((tok) => !existingAllowedTokens.has(tok));
  if (unknownTokens.length > 0) {
    throw new ManagerCommunicationWhatsappTemplatesValidationException(
      `Template contains unsupported placeholder token(s): ${unknownTokens.map((tok) => `{${tok}}`).join(', ')}`,
    );
  }
  if (currentBody) {
    const extractTokens = (text: string): Set<string> => new Set(text.match(/\{\{[a-zA-Z0-9_.]+\}\}|\{[a-zA-Z0-9_.]+\}/g) ?? []);
    const existingTokens = extractTokens(currentBody);
    const nextTokens = extractTokens(nextBody);
    const missing = Array.from(existingTokens).filter((tok) => !nextTokens.has(tok));
    if (missing.length > 0) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException(
        `Template is missing required placeholder(s): ${missing.join(', ')}`,
      );
    }
  }
}

/**
 * Resolves tenant library name and renders the server-side test WhatsApp message preview.
 */
export async function renderServerWhatsappTestMessage(
  manager: EntityManager,
  libraryId: string,
  templateBody: string,
  phone: string,
): Promise<string> {
  const libRows = (await manager.query(
    `SELECT NULLIF(BTRIM(name), '') AS "libraryName"
       FROM public.libraries
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId],
  )) as Array<{ libraryName?: string | null }>;
  const resolvedLibraryName = libRows[0]?.libraryName?.trim() || 'Library';

  return renderWhatsappTemplatePreview(templateBody, {
    studentName: 'Test Student',
    amount: 'INR 1,200',
    dueDate: '2026-01-31',
    planName: 'Sample Plan',
    libraryName: resolvedLibraryName,
    seat: 'S-01',
    phone: maskPhoneForAudit(phone),
  });
}
