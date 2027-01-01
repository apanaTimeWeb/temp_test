'use client';

import React, { useMemo } from 'react';
import type { SemanticCellParams as ICellRendererParams, SemanticColumnDef as ColDef } from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectorySemanticTable';
import type { SuperadminUserData, SuperadminUsersStatus } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import { maskSensitiveData } from '@/app/frontend_superadmin/superadmin_users/users_directory/utils/SuperadminUsersDirectoryMaskSensitiveData';
import { Ban, Check, KeyRound, Mail, MessageSquare, Pencil, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';

function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'assetId', 'libraryId', 'planId', 'subscriptionId', 'transactionId', 'invoiceId', 'refundId', 'requestId', 'ruleId', 'messageId', 'noticeId', 'complaintId', 'entryId', 'backupId', 'enquiryId', 'studentId', 'memberId', 'branchId', 'scheduleId', 'logId', 'smartId', 'receiptNumber', 'ticketId', 'lockerId', 'seatNo', 'code', 'slug', 'key', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

interface UseUsersDirectoryColumnsParams {
  t: (key: string, values?: Record<string, string | number>) => string;
  handleOpenEdit: (user: SuperadminUserData) => void;
  toggleStatus: (id: string, current: SuperadminUsersStatus) => void;
  handleDeleteUser?: (user: SuperadminUserData) => void;
  handleResetPassword: (user: SuperadminUserData) => void;
  handleOpenSecurity: (user: SuperadminUserData) => void;
  handleQuickWhatsApp: (user: SuperadminUserData) => void;
}

export function useUsersDirectoryColumns({
  t,
  handleOpenEdit,
  toggleStatus,
  handleDeleteUser,
  handleResetPassword,
  handleOpenSecurity,
  handleQuickWhatsApp,
}: UseUsersDirectoryColumnsParams) {
  return useMemo<ColDef<SuperadminUserData>[]>(
    () => [
      {
        field: 'name',
        headerName: t('COPY.TABLE_COLUMN_NAME'),
        flex: 1.2,
        minWidth: 135,
        cellClass: 'sa-cell-primary-bold',
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => {
          const name = p.value ?? '';
          return (
            <div className="flex items-center gap-2 h-full max-w-[165px]">
              <div className="h-7 w-7 rounded-full bg-primary text-on-primary font-bold flex items-center justify-center text-xs shadow-sm ring-2 ring-focus-ring shrink-0">
                {name.charAt(0)}
              </div>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="font-semibold text-text-primary truncate">{name}</span>
                <span className="text-xs text-text-secondary font-normal truncate">{p.data?.username ?? ''}</span>
              </div>
            </div>
          );
        },
      },
      {
        field: 'email',
        headerName: t('COPY.TABLE_COLUMN_EMAIL'),
        flex: 1.5,
        minWidth: 145,
        cellClass: 'sa-cell-muted',
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => {
          const user = p.data;
          const phone = user?.phone;
          return (
            <div className="flex flex-col justify-center gap-1 leading-tight">
              <span className="text-text-primary text-xs sm:text-sm font-mono truncate">{maskSensitiveData(String(p.value ?? ''))}</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {phone && <span className="text-xs font-mono text-text-secondary">{maskSensitiveData(phone)}</span>}
                <div className="flex items-center gap-1 ml-auto shrink-0">
                  {user?.email && (
                    <a
                      href={`mailto:${user.email}?subject=${encodeURIComponent('Smart Library SaaS Access Notice')}&body=${encodeURIComponent(`Dear ${user.name},\n\n`)}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover motion-safe:transition-colors shrink-0"
                      title={`Email ${user.name}`}
                      aria-label={`Email ${user.name}`}
                    >
                      <Mail size={12} />
                    </a>
                  )}
                  {user && (
                    <button
                      type="button"
                      onClick={() => handleQuickWhatsApp(user)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-success bg-success-bg text-success-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
                      title={`WhatsApp chat with ${user.name}`}
                      aria-label={`WhatsApp chat with ${user.name}`}
                    >
                      <MessageSquare size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        field: 'role',
        headerName: t('COPY.TABLE_COLUMN_ROLE'),
        flex: 0.9,
        minWidth: 95,
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => {
          const label =
            p.value === 'SuperAdmin'
              ? t('COPY.ROLE_SUPERADMIN_SYSTEM')
              : p.value === 'Admin'
                ? t('COPY.ROLE_ADMIN_TENANT_OWNER')
                : t('COPY.ROLE_MANAGER_STAFF');
          return (
            <span
              title={label}
              className={`inline-flex items-center max-w-[118px] truncate whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-semibold border ${
                p.value === 'SuperAdmin'
                  ? 'bg-primary-subtle text-primary-text border-border'
                  : p.value === 'Admin'
                  ? 'bg-info-bg text-info-text border-info'
                  : 'bg-surface text-text-primary border-border'
              }`}
            >
              <span className="truncate">{label}</span>
            </span>
          );
        },
      },
      {
        field: 'branch',
        headerName: t('COPY.TABLE_COLUMN_BRANCH_TENANT'),
        flex: 1,
        minWidth: 110,
        cellClass: 'sa-cell-muted',
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => (
          <span className="block max-w-[120px] text-text-primary text-xs font-medium leading-snug">{p.value ?? ''}</span>
        ),
      },
      {
        field: 'twoFactor',
        headerName: t('COPY.TABLE_COLUMN_2FA'),
        flex: 0.7,
        minWidth: 90,
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, boolean>) => (
          <span className="inline-flex items-center gap-1">
            <span className="sr-only">
              {t('COPY.TWO_FACTOR_AUTHENTICATION')} {p.value ? t('COPY.TWO_FACTOR_ENABLED') : t('COPY.TWO_FACTOR_DISABLED')}
            </span>
            {p.value ? (
              <span className="inline-flex items-center gap-1 text-success-text text-xs font-medium">
                <ShieldCheck aria-hidden="true" size={16} />
                <span>ON</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-danger-text text-xs font-medium">
                <ShieldAlert aria-hidden="true" size={16} />
                <span>OFF</span>
              </span>
            )}
          </span>
        ),
      },
      {
        field: 'status',
        headerName: t('COPY.TABLE_COLUMN_STATUS'),
        flex: 0.8,
        minWidth: 110,
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => {
          const isActive = p.value === 'Active';
          const isLocked = p.value === 'Locked';
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                isActive
                  ? 'bg-success-bg text-success-text border-success'
                  : isLocked
                    ? 'bg-warning-bg text-warning-text border-warning'
                    : 'bg-danger-bg text-danger-text border-danger'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-success motion-safe:animate-pulse' : isLocked ? 'bg-warning' : 'bg-danger'}`} />
              {isActive ? t('COPY.STATUS_ACTIVE') : isLocked ? t('COPY.STATUS_LOCKED') : t('COPY.STATUS_SUSPENDED')}
            </span>
          );
        },
      },
      {
        field: 'lastLogin',
        headerName: t('COPY.TABLE_COLUMN_LAST_LOGIN'),
        flex: 1,
        minWidth: 120,
        cellClass: 'sa-cell-muted-sm',
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, string>) => {
          const val = p.value ?? '';
          if (val === 'Never' || !val) return <span className="text-text-secondary text-xs">{t('COPY.NEVER')}</span>;
          const parsed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val) ? new Date(val) : null;
          const formatted = parsed && !Number.isNaN(parsed.getTime())
            ? `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')} ${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`
            : val;
          return <span className="text-text-secondary text-xs whitespace-nowrap tabular-nums" title={val}>{formatted}</span>;
        },
      },
      {
        headerName: t('COPY.TABLE_COLUMN_ACTIONS'),
        flex: 1.4,
        minWidth: 145,
        cellRenderer: (p: ICellRendererParams<SuperadminUserData, unknown>) =>
          p.data ? (
            <div className="grid grid-cols-2 gap-1 w-max items-center">
              <button
                type="button"
                onClick={() => handleOpenEdit(p.data!)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap px-1.5 py-0.5 rounded-lg border border-success bg-success-bg text-success-text hover:bg-success-bg text-xs font-semibold cursor-pointer motion-safe:transition-colors"
                title="Edit User Permissions"
                data-testid={`superadmin-users-users-overview-edit-1-${getSuperadminInteractiveTestIdSuffix(p.data)}`}
              >
                <Pencil size={11} />
                <span>{t('COPY.EDIT')}</span>
              </button>
              <button
                type="button"
                onClick={() => (p.data!.status === 'Locked' ? handleOpenSecurity(p.data!) : toggleStatus(p.data!.id, p.data!.status))}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap px-1.5 py-0.5 rounded-lg border border-warning bg-warning-bg text-warning-text hover:bg-warning-bg text-xs font-semibold cursor-pointer motion-safe:transition-colors"
                title={p.data.status === 'Active' ? 'Suspend Account' : p.data.status === 'Locked' ? 'Unlock via Security & Sessions' : 'Activate Account'}
                data-testid={`superadmin-users-users-overview-action-suspend-2-${getSuperadminInteractiveTestIdSuffix(p.data)}`}
              >
                {p.data.status === 'Active' ? <Ban size={11} /> : <Check size={11} className="text-success-text" />}
                <span>{p.data.status === 'Active' ? t('COPY.ACTION_SUSPEND') : p.data.status === 'Locked' ? 'Unlock' : t('COPY.ACTION_ACTIVATE')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetPassword(p.data!)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap px-1.5 py-0.5 rounded-lg border border-primary bg-primary-subtle text-primary-text hover:bg-primary-subtle text-xs font-semibold cursor-pointer motion-safe:transition-colors"
                title="Require Password Reset on Next Login"
                data-testid={`superadmin-users-users-overview-reset-pwd-3-${getSuperadminInteractiveTestIdSuffix(p.data)}`}
              >
                <KeyRound size={11} />
                <span>{t('COPY.RESET_PWD')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenSecurity(p.data!)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap px-1.5 py-0.5 rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 text-xs font-semibold cursor-pointer motion-safe:transition-colors col-span-2"
                title="Security, Lock, MFA & Sessions"
                data-testid={`superadmin-users-users-overview-security-${getSuperadminInteractiveTestIdSuffix(p.data)}`}
              >
                <ShieldCheck size={11} />
                <span>{t('COPY.SECURITY_ACTION')}</span>
              </button>
              {handleDeleteUser && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteUser(p.data!);
                  }}
                  className="inline-flex items-center justify-center gap-1 whitespace-nowrap px-1.5 py-0.5 rounded-lg border border-danger bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger text-xs font-semibold cursor-pointer motion-safe:transition-colors"
                  title={t('COPY.DELETE')}
                  aria-label={`${t('COPY.DELETE')} ${p.data.name}`}
                  data-testid={`superadmin-users-users-overview-delete-4-${getSuperadminInteractiveTestIdSuffix(p.data)}`}
                >
                  <Trash2 size={11} />
                  <span>{t('COPY.DELETE')}</span>
                </button>
              )}
            </div>
          ) : null,
      },
    ],
    [t, handleOpenEdit, toggleStatus, handleDeleteUser, handleResetPassword, handleOpenSecurity, handleQuickWhatsApp]
  );
}
