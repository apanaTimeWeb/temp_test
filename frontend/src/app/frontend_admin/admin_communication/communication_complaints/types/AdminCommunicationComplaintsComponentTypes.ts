import type { AdminCommunicationComplaintStatus } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import type { AdminCommunicationComplaintFormValues } from '@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema';
import type { ReactNode } from 'react';
import type { SubmitHandler,UseFormReturn } from 'react-hook-form';

export type AdminCommunicationComplaintsScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export interface AdminCommunicationComplaintAddModalProps {
  form: UseFormReturn<AdminCommunicationComplaintFormValues>;
  onClose: () => void;
  onSubmit: SubmitHandler<AdminCommunicationComplaintFormValues>;
  isDemoMode: boolean;
  branches?: ReadonlyArray<{ id: string; name: string }>;
  isAllBranches?: boolean;
}

export type CStatus = AdminCommunicationComplaintStatus;

export interface Complaint {
  id: string;
  branchId?: string;
  title: string;
  student: string;
  description: string;
  status: CStatus;
  date: string;
  resolvedBy: string;
  resolvedDate: string;
  resolvedNote: string;
  branchName?: string;
  isEscalatedToHq?: boolean;
  category?: string;
  priority?: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  seatNumber?: string;
  studentPhone?: string;
  studentEmail?: string;
  ticketNumber?: string;
}

export interface AdminCommunicationComplaintsHarnessProps {
  children: ReactNode;
  scenario?: AdminCommunicationComplaintsScenario;
}
