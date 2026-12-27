import { z } from 'zod';

/** Ticket draft validation aligned with backend DTO widths (subject<=180, description<=2000) and Urgent priority. */
export const managerHelpSupportTicketDraftSchema = z.object({
  category: z.enum(['billing', 'technical', 'feature', 'account', 'general']),
  subject: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(2000),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
});

export type ManagerSettingsHelpSupportTicketDraft = z.infer<typeof managerHelpSupportTicketDraftSchema>;
