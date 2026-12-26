import type { ReactNode } from 'react';

export type AdminCommunicationWhatsappLogsScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export type AdminCommunicationWhatsappLogType = 'welcome' | 'fee_reminder' | 'receipt' | 'notice' | 'renewal';
export type AdminCommunicationWhatsappLogStatus = 'Pending' | 'Sent' | 'Delivered' | 'Read' | 'Failed' | 'Unknown';

/** Typed WhatsApp dispatch log record synchronized with backend domain. */
export interface AdminCommunicationWhatsappLog {
  id: string;
  branchId?: string;
  dateTime: string;
  phone: string;
  student: string;
  type: AdminCommunicationWhatsappLogType;
  status: AdminCommunicationWhatsappLogStatus;
  error: string;
  message: string;
  branch?: string;
  dispatchMode?: 'auto_api_single' | 'manual_free_web';
}

export interface AdminCommunicationWhatsappLogsHarnessProps {
  children: ReactNode;
  scenario?: AdminCommunicationWhatsappLogsScenario;
}
