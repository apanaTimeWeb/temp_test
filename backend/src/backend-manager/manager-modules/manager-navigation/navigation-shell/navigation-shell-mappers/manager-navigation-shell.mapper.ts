// RESPONSIBILITY: Pure SQL-to-Domain and Domain-to-DTO mappers for manager-navigation/navigation-shell (Rule 89).
// FLOW: Repository SQL row -> mapper.toDomain() -> Service -> mapper.toDto() -> Controller

import {
  MANAGER_NAVIGATION_ALL_BRANCHES_LABEL,
  MANAGER_NAVIGATION_DEFAULT_CATEGORY,
  MANAGER_NAVIGATION_DEFAULT_PRIORITY,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';

import type {
  ManagerNavigationNotificationDomainModel,
  ManagerNavigationNotificationSqlRow,
  ManagerNavigationProfileDomainModel,
  ManagerNavigationProfileSqlRow,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-domain/manager-navigation-shell.domain.js';
import type {
  ManagerNavigationNotificationItem,
  ManagerNavigationProfileData,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-dto/manager-navigation-shell.dto.js';

/**
 * Converts a raw PostgreSQL notification row into a pure domain model.
 * @param row - Raw parameterized SQL row from `admin_notifications` joined with `admin_notification_reads`.
 * @returns Normalized domain model with ISO-8601 `createdAt` string.
 */
export function mapNotificationRowToDomain(
  row: ManagerNavigationNotificationSqlRow,
): ManagerNavigationNotificationDomainModel {
  const createdAt =
    row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? '');
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    createdAt,
    category: String(row.category ?? MANAGER_NAVIGATION_DEFAULT_CATEGORY),
    priority: String(row.priority ?? MANAGER_NAVIGATION_DEFAULT_PRIORITY).toLowerCase(),
    isRead: Boolean(row.is_read),
    branchName: String(row.branch_name ?? MANAGER_NAVIGATION_ALL_BRANCHES_LABEL),
  };
}

/**
 * Converts a notification domain model into the frozen HTTP response DTO (preserving contract alias keys).
 * @param model - Normalized notification domain model.
 * @returns Serialized header notification item matching the frontend Zod contract.
 */
export function mapNotificationDomainToDto(
  model: ManagerNavigationNotificationDomainModel,
): ManagerNavigationNotificationItem {
  return {
    id: model.id,
    title: model.title,
    message: model.message,
    description: model.message,
    createdAt: model.createdAt,
    category: model.category,
    priority: model.priority,
    isRead: model.isRead,
    read: model.isRead,
    branchName: model.branchName,
    branch: model.branchName,
  };
}

/**
 * Converts a raw profile SQL row and verified tenant scope into a pure profile domain model.
 * @param row - Raw SQL row from `public.users`.
 * @param scope - Verified tenant/branch/actor UUIDs.
 * @returns Normalized profile domain model.
 */
export function mapProfileRowToDomain(
  row: ManagerNavigationProfileSqlRow,
  scope: { readonly tenantId: string; readonly branchId: string | null; readonly userId: string },
): ManagerNavigationProfileDomainModel {
  return {
    userName: row.display_name ?? '',
    userEmail: row.email ?? '',
    libraryName: row.library_name ?? '',
    branchLabel: row.branch_label ?? '',
    tenantId: scope.tenantId,
    branchId: scope.branchId,
    userId: scope.userId,
    photoUrl: row.has_photo ? '/api/v1/manager/navigation/profile/photo' : null,
  };
}

/**
 * Converts a profile domain model into the frozen HTTP response DTO.
 * @param model - Normalized profile domain model.
 * @returns Serialized header profile payload.
 */
export function mapProfileDomainToDto(
  model: ManagerNavigationProfileDomainModel,
): ManagerNavigationProfileData {
  return {
    userName: model.userName,
    userEmail: model.userEmail,
    libraryName: model.libraryName,
    branchLabel: model.branchLabel,
    tenantId: model.tenantId,
    branchId: model.branchId,
    userId: model.userId,
    photoUrl: model.photoUrl,
  };
}
