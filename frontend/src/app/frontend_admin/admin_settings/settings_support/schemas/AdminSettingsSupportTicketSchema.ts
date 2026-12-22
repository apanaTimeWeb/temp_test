import { ADMIN_SUPPORT_TICKET_CATEGORIES, ADMIN_SUPPORT_TICKET_PRIORITIES } from '@/app/frontend_admin/admin_settings/settings_support/constants/admin_settings_support.constants';
import { z } from 'zod';

export const AdminSupportTicketSchema = z.object({
  category: z.enum(ADMIN_SUPPORT_TICKET_CATEGORIES, { required_error: 'Select a ticket category.' }),
  priority: z.enum(ADMIN_SUPPORT_TICKET_PRIORITIES, { required_error: 'Select a priority.' }),
  subject: z.string().trim().min(3, 'Enter a ticket subject (at least 3 characters).').max(160, 'Subject must be 160 characters or fewer.'),
  description: z.string().trim().min(5, 'Describe the issue (at least 5 characters).').max(4000, 'Description must be 4,000 characters or fewer.'),
});

export type AdminSupportTicketFormValues = z.infer<typeof AdminSupportTicketSchema>;
