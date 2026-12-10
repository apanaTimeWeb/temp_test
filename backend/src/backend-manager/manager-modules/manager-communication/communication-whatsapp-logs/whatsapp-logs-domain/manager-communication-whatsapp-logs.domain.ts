// RESPONSIBILITY: Domain contracts for manager WhatsApp delivery logs.
// FLOW: ManagerCommunicationWhatsappLogsCommandController | ManagerCommunicationWhatsappLogsQueryController | ManagerCommunicationWhatsappLogsRepository | ManagerCommunicationWhatsappLogsService -> manager-communication-whatsapp-logs.domain.ts

export interface ManagerWhatsappLogDomain {
  id: string;
  branchId: string;
  memberId: string | null;
  studentName: string | null;
  templateId: string | null;
  recipientPhone: string;
  status: string;
  messageType: string;
  dispatchMode: string;
  messageContent: string;
  errorMessage: string | null;
  createdAt: string;
}
