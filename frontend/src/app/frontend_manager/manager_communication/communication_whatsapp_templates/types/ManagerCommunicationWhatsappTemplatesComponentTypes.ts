// RESPONSIBILITY: Module-local component props, scope, error key, and WhatsApp template types.

import type { ManagerCommunicationWhatsappTemplatesSearchParams } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesMainTypes';
import type { ReactNode } from 'react';

export type TemplateDispatchChannel = 'auto_api_single' | 'manual_free_web';

export interface Template {
  id: string;
  templateKey?: string;
  label: string;
  icon: string;
  body: string;
  dispatchChannel?: TemplateDispatchChannel;
  revision?: number;
}

export interface TemplateMeta {
  icon: ReactNode;
  conditionTag: string;
  conditionDesc: string;
  badge: string;
  iconBox: string;
  accentBorder: string;
  ring: string;
}

export interface StudentSampleProfile {
  id: string;
  label: string;
  badge: string;
  name: string;
  amount: string;
  duedate: string;
  planname: string;
  libraryname: string;
  phone: string;
  seat: string;
}

export interface VariableDiagnostics {
  totalTokens: number;
  validTokens: string[];
  aliasTokens: { token: string; suggested: string }[];
  unknownTokens: string[];
  isAllValid: boolean;
}

export type ManagerCommunicationWhatsappTemplatesRouteQueryProps = {
  view?: string;
  id?: string;
  name?: string;
  phone?: string;
  smartId?: string;
};

export type ManagerCommunicationWhatsappTemplatesPageProps = {
  searchParams?: Promise<ManagerCommunicationWhatsappTemplatesSearchParams>;
};

export interface ManagerWhatsappTemplatesTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

export interface ManagerWhatsappTemplatesKeyFilters {
  category?: string;
  search?: string;
}

export type ManagerWhatsappTemplatesErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'SAVE_FAILED'
  | 'TEST_FAILED'
  | 'INVALID_RESPONSE_SCHEMA';
