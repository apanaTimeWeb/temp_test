// RESPONSIBILITY: Pure RAG formatter for support-tickets (no PII phone/email/contact exposure, no I/O).
// FLOW: SuperadminSupportTicketsService -> superadmin-support-tickets-rag.mapper.ts

import type { SupportTicketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export function buildSupportTicketsRagContext(
  items: readonly SupportTicketRecord[],
  total: number,
): { text: string; tokens: number } {
  const lines = items.map(
    (t, i) => `[ticket-${i + 1}] (${t.status}/${t.priority}): ${t.subject}`,
  );
  const text = `Support Tickets (${items.length}/${total}):\n` + lines.join('\n');
  return { text, tokens: Math.ceil(text.length / 4) };
}
