import enMessages from '@/app/frontend_manager/manager_communication/communication_notification_center/locales/manager_communication_notification_center_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_communication/communication_notification_center/locales/manager_communication_notification_center_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const notificationCenterTestMessages = {
  en: enMessages,
  hi: hiMessages,
} as const;
