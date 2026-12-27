// RESPONSIBILITY: Zod schema for the notification composer draft aligned with backend CreateManagerNotificationDto.

import {
  MANAGER_NOTIFICATION_CENTER_LIMITS,
  MANAGER_NOTIFICATION_CHANNELS,
  MANAGER_NOTIFICATION_TYPES,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import { z } from 'zod';

export const managerCommunicationNotificationDraftSchema = z.object({
  recipient: z.string().trim().min(1).max(MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX),
  type: z.enum(MANAGER_NOTIFICATION_TYPES),
  channel: z.enum(MANAGER_NOTIFICATION_CHANNELS),
  message: z.string().trim().min(1).max(MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX),
  recipientPhone: z
    .string()
    .trim()
    .max(32)
    .optional()
    .refine((val) => !val || val.length >= 6, 'Please enter a valid phone number'),
  recipientEmail: z
    .string()
    .trim()
    .max(254)
    .optional()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Please enter a valid email address'),
});

export type ManagerCommunicationNotificationCenterNotificationDraft = z.infer<
  typeof managerCommunicationNotificationDraftSchema
>;
