/** Module-local component props and UI/state types extracted from component files. */
import type { ManagerCommunicationWhatsappTemplatesSearchParams } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesMainTypes';

export type TemplateDispatchChannel = 'auto_api_single' | 'manual_free_web';

export interface Template {
  id: string;
  templateKey?: string;
  label: string;
  icon: string;
  body: string;
  dispatchChannel?: TemplateDispatchChannel;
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

// RESPONSIBILITY: Render the ManagerCommunicationWhatsappTemplates feature view and preserve route query context.
// DATA FLOW: Next.js searchParams -> route page -> Main props -> feature view.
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
