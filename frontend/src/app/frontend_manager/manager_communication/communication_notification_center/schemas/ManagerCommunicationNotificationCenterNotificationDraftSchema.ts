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
});

export type ManagerCommunicationNotificationCenterNotificationDraft = z.infer<
  typeof managerCommunicationNotificationDraftSchema
>;
