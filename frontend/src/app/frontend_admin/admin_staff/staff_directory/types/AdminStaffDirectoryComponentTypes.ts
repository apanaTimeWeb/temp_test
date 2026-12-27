import type useAdminStaffDirectory from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectory';
import type { AdminStaffDirectoryCreateManagerFormValues, AdminStaffDirectoryManager, AdminStaffDirectoryTab } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type {
  AdminStaffResetPasswordPayload,
  AdminStaffResetPasswordResult,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import type { ReactNode } from 'react';

export const AdminStaffDirectoryScenarios = ['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED'] as const;
export type AdminStaffDirectoryScenario = (typeof AdminStaffDirectoryScenarios)[number];

export interface AdminStaffDirectoryAuditSectionProps {
  tab: Extract<AdminStaffDirectoryTab, AdminStaffDirectoryAuditSectionTabSubset>;
  staffId?: string;
}

export interface AdminStaffSessionRecord {
  id: string;
  staffId: string;
  managerName: string;
  operatingSystem: string;
  ipAddress: string;
  location: string;
  status: string;
  lastSeenAt: string;
}

export interface AdminStaffLoginHistoryRecord {
  id: string;
  staffId: string;
  managerName: string;
  occurredAt: string;
  status: string;
  failureReason: string | null;
  ipAddress: string;
  device: string;
}

export interface AdminStaffActivityRecord {
  id: string;
  staffId: string | null;
  actorName: string;
  operation: string;
  outcome: string;
  resourceType: string | null;
  resourceId: string | null;
  detail: string | null;
  occurredAt: string;
}

/** AD-U28-B03: the temporary credential is generated server-side and surfaced once from the create response. */
export interface AdminStaffDirectoryCreatedCredentials {
  temporaryPassword: string;
  mustChangePassword: boolean;
  createdStaffId?: string;
}

export type AdminStaffDirectoryCreateManagerOutcome =
  | AdminStaffDirectoryCreateManagerFormOnCreateSubset
  | ({ status: AdminStaffDirectoryCreateManagerFormOnCreateSubset } & Partial<AdminStaffDirectoryCreatedCredentials>);

export interface AdminStaffDirectoryCreateManagerFormProps {
  onCreate: (
    values: AdminStaffDirectoryCreateManagerFormValues,
  ) => AdminStaffDirectoryCreateManagerOutcome | Promise<AdminStaffDirectoryCreateManagerOutcome>;
  onUploadPhoto?: (staffId: string, file: File) => Promise<boolean>;
  canCreate: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onCreatedFlowComplete?: () => void;
}

export interface AdminStaffDirectoryDetailLogsSectionProps { model: ReturnType<typeof useAdminStaffDirectory>; onBack: () => void; }

export interface AdminStaffDirectoryManagerTableProps {
  managers: readonly AdminStaffDirectoryManager[];
  filterStatus?: AdminStaffDirectoryManager['status'];
  tab?: Extract<AdminStaffDirectoryTab, AdminStaffDirectoryManagerTableTabSubset>;
  onSelectManager: (manager: AdminStaffDirectoryManager) => void;
  onUpdateStatus?: (managerId: string, status: AdminStaffDirectoryManager['status']) => void;
  onEditProfile?: (managerId: string, payload: { name: string; phone: string; roleLabel?: string; baseSalaryMinor?: string; currency?: string; bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string } }) => Promise<boolean>;
  onUploadPhoto?: (staffId: string, file: File) => Promise<boolean>;
  dateFrom?: string;
  dateTo?: string;
  onDateFromChange?: (val: string) => void;
  onDateToChange?: (val: string) => void;
  isSavingProfile?: boolean;
  onResetPassword?: (managerId: string, payload: AdminStaffResetPasswordPayload) => Promise<AdminStaffResetPasswordResult>;
  isResettingPassword?: boolean;
  onDelete?: (managerId: string) => Promise<void> | void;
  isDeleting?: boolean;
}

export interface AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionProps {
  model: ReturnType<typeof useAdminStaffDirectory>;
}

export interface AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSectionProps {
  model: ReturnType<typeof useAdminStaffDirectory>;
}

export interface AdminStaffDirectoryHarnessProps {
  children: ReactNode;
  scenario?: AdminStaffDirectoryScenario;
}

export type AdminStaffDirectoryNavigationItemLabelKey = 'NAV_ALL' | 'NAV_STAFF' | 'NAV_ADD' | 'NAV_ACTIVE' | 'NAV_SUSPENDED' | 'NAV_DEACTIVATED' | 'NAV_SESSIONS' | 'NAV_HISTORY' | 'NAV_ACTIVITY';
export type AdminStaffDirectoryManagerDetailTab = 'overview' | 'history' | 'activity';

export type AdminStaffDirectoryAuditSectionTabSubset = 'sessions' | 'history' | 'activity';
export type AdminStaffDirectoryCreateManagerFormOnCreateSubset = 'created' | 'duplicate' | 'blocked';
export type AdminStaffDirectoryManagerTableTabSubset = 'all' | 'staff' | 'active' | 'suspended' | 'deactivated';
