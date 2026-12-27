export const AdminMembersDirectoryScenarios = ['ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED'] as const;
export type AdminMembersDirectoryScenario = (typeof AdminMembersDirectoryScenarios)[number];
import type { ADMIN_MEMBERS_EXPORT_STATUS_OPTIONS } from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import type useAdminMembersDirectoryMain from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryMain';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type { ReactNode } from 'react';

export type AdminMembersDirectoryDataToolsViewMode = 'export' | 'documents';

export interface AdminMembersDirectoryDataToolsViewProps { mode: AdminMembersDirectoryDataToolsViewMode; members: readonly AdminMembersMember[]; }

export type AdminMembersExportStatusFilter = (typeof ADMIN_MEMBERS_EXPORT_STATUS_OPTIONS)[number]['value'];

export interface AdminMembersDirectoryMemberFormProps { model: ReturnType<typeof useAdminMembersDirectoryMain>; }

export interface AdminMembersMemberTableProps {
  members: readonly AdminMembersMember[];
  filterStatus?: AdminMembersMember['status'];
  onSelectMember: (member: AdminMembersMember) => void;
  onAction: (action: string, member: AdminMembersMember) => void;
  onDeleteMember?: (member: AdminMembersMember) => void;
  canMutate?: boolean;
  selectedIds?: string[];
  onToggleSelectOne?: (id: string) => void;
  onToggleSelectAll?: () => void;
  onQuickWhatsApp?: (member: AdminMembersMember) => void;
  onFilteredIdsChange?: (ids: readonly string[]) => void;
}

export interface AdminMembersDirectorySecondaryViewsProps { model: ReturnType<typeof useAdminMembersDirectoryMain>; }

export interface AdminMembersDirectoryViewProps {
  model: ReturnType<typeof useAdminMembersDirectoryMain>;
}

export interface AdminMembersDirectoryViewMAINDASHBOARDVIEWSSectionProps {
  model: ReturnType<typeof useAdminMembersDirectoryMain>;
}

export interface AdminMembersDirectoryHarnessProps {
  children: ReactNode;
  scenario?: AdminMembersDirectoryScenario;
}

export type AdminMembersRenewalUnit = 'day' | 'week';
