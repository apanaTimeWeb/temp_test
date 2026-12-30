'use client';
// DATA FLOW: useAdminStaffDirectory -> this hook -> staff_directory API mutations and idempotency-key refs.

import {
  type AdminStaffResetPasswordPayload,
  createAdminStaffMember,
  deleteAdminStaffMember,
  resetAdminStaffPassword,
  updateAdminStaffMember,
  uploadAdminStaffPhoto,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import { ADMIN_STAFF_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import type {
  AdminStaffDirectoryCreateManagerFormValues,
  AdminStaffDirectoryManager,
  AdminStaffDirectoryTab,
} from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryCreateManagerOutcome } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { isStaffDirectoryConflictError } from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';

type CreatePayload = { branchId: string; name: string; username: string; email: string; phone: string; password?: string; status?: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; staffCode?: string; roleLabel?: string; baseSalaryMinor?: string; currency?: string; bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string; upiId?: string } };
type UpdateVars = { managerId: string; status: AdminStaffDirectoryManager['status']; apiStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'; idempotencyKey: string };
type IdempotencySlot = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: IdempotencySlot }, sig: string): string {
  if (ref.current && ref.current.sig === sig) return ref.current.key;
  const next = { sig, key: createIdempotencyKey() };
  ref.current = next;
  return next.key;
}

function hashSecretForFingerprint(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

interface Params {
  managers: AdminStaffDirectoryManager[]; selectedBranchId?: string; firstBranchId?: string; viewingManagerId: string | null;
  setActiveTab: (tab: AdminStaffDirectoryTab) => void;
  setViewingManager: React.Dispatch<React.SetStateAction<AdminStaffDirectoryManager | null>>;
  fmtErr: (err: unknown, key: string) => string;
}

/** Owns staff directory create, status-update, password-reset, and delete mutations with per-intent idempotency keys. */
export function useAdminStaffDirectoryMutations({ managers, selectedBranchId, viewingManagerId, setViewingManager, fmtErr }: Params) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<IdempotencySlot>(null);
  const updateKeyRef = useRef<IdempotencySlot>(null);
  const resetPasswordKeyRef = useRef<IdempotencySlot>(null);
  const photoKeyRef = useRef<IdempotencySlot>(null);
  const deleteKeyRef = useRef<IdempotencySlot>(null);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const invalidateAll = useCallback(() => queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all }), [queryClient]);
  const createMutation = useMutation({
    mutationFn: (vars: { payload: CreatePayload; idempotencyKey: string }) => createAdminStaffMember(vars.payload, vars.idempotencyKey),
    onSuccess: async () => { createKeyRef.current = null; await invalidateAll(); },
    onError: (err) => toast.error(fmtErr(err, 'CREATE_ERROR'), { id: 'admin-staff-directory-create-error' }),
  });
  const updateMutation = useMutation({
    mutationFn: (vars: UpdateVars) => updateAdminStaffMember(vars.managerId, { status: vars.apiStatus }, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      updateKeyRef.current = null;
      await invalidateAll();
      if (viewingManagerId === vars.managerId) setViewingManager((prev) => (prev ? { ...prev, status: vars.status } : null));
      toast.success(t('STATUS_UPDATE_SUCCESS', { status: vars.status === 'Active' ? t('STATUS_ACTIVE') : vars.status === 'Suspended' ? t('STATUS_SUSPENDED') : t('STATUS_DEACTIVATED') }), { id: 'admin-staff-directory-status-updated' });
    },
    onError: (err) => toast.error(fmtErr(err, 'STATUS_UPDATE_ERROR'), { id: 'admin-staff-directory-status-error' }),
  });
  const resetPasswordMutation = useMutation({
    mutationFn: (vars: { managerId: string; payload: AdminStaffResetPasswordPayload; idempotencyKey: string }) => resetAdminStaffPassword(vars.managerId, vars.payload, vars.idempotencyKey),
    onSuccess: async () => { resetPasswordKeyRef.current = null; await invalidateAll(); toast.success(t('RESET_PASSWORD_SUCCESS'), { id: 'admin-staff-directory-password-reset' }); },
    onError: (err) => { resetPasswordKeyRef.current = null; toast.error(fmtErr(err, 'RESET_PASSWORD_ERROR'), { id: 'admin-staff-directory-password-reset-error' }); },
  });
  const deleteMutation = useMutation({
    mutationFn: (vars: { managerId: string; idempotencyKey: string }) => deleteAdminStaffMember(vars.managerId, vars.idempotencyKey),
    onSuccess: async (_data, vars) => {
      deleteKeyRef.current = null;
      await invalidateAll();
      if (viewingManagerId === vars.managerId) setViewingManager(null);
      toast.success(t('DELETE_SUCCESS'), { id: 'admin-staff-directory-deleted' });
    },
    onError: (err) => toast.error(fmtErr(err, 'DELETE_ERROR'), { id: 'admin-staff-directory-delete-error' }),
  });

  const FULL_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const handleAddManager = async (values: AdminStaffDirectoryCreateManagerFormValues): Promise<AdminStaffDirectoryCreateManagerOutcome> => {
    if (createMutation.isPending) return 'blocked';
    const rawBranchId = values.branchId.trim();
    const targetBranchId = FULL_UUID_REGEX.test(rawBranchId) ? rawBranchId : (selectedBranchId && FULL_UUID_REGEX.test(selectedBranchId.trim()) ? selectedBranchId.trim() : '');
    if (!targetBranchId) return 'blocked';
    if (managers.some((m) => m.username.toLowerCase() === values.username.trim().toLowerCase() || m.email.toLowerCase() === values.email.trim().toLowerCase())) return 'duplicate';
    const manualPassword = values.passwordSetup === 'manual' ? (values.manualPassword?.trim() ?? '') : undefined;
    const bankDetails = { ...(values.bankName?.trim() ? { bankName: values.bankName.trim() } : {}), ...(values.accountNoMasked?.trim() ? { accountNoMasked: values.accountNoMasked.trim() } : {}), ...(values.ifsc?.trim() ? { ifsc: values.ifsc.trim().toUpperCase() } : {}), ...(values.upiId?.trim() ? { upiId: values.upiId.trim() } : {}) };
    const payload: CreatePayload = {
      branchId: targetBranchId, name: values.fullName.trim(), username: values.username.trim(), email: values.email.trim(), phone: values.phone.trim(), status: values.initialStatus === 'Suspended' ? 'SUSPENDED' : 'ACTIVE',
      ...(manualPassword ? { password: manualPassword } : {}), ...(values.staffCode?.trim() ? { staffCode: values.staffCode.trim() } : {}), ...(values.roleLabel?.trim() ? { roleLabel: values.roleLabel.trim() } : {}), ...(values.baseSalaryMinor?.trim() ? { baseSalaryMinor: values.baseSalaryMinor.trim() } : {}), ...(values.currency?.trim() ? { currency: values.currency.trim().toUpperCase() } : {}), ...(Object.keys(bankDetails).length > 0 ? { bankDetails } : {}),
    };
    const sig = JSON.stringify({ ...payload, ...(manualPassword ? { password: hashSecretForFingerprint(manualPassword) } : {}) });
    try {
      const result = await createMutation.mutateAsync({ payload, idempotencyKey: resolveIdempotencyKey(createKeyRef, sig) });
      return { status: 'created', temporaryPassword: result.temporaryPassword, mustChangePassword: result.mustChangePassword, createdStaffId: result.manager.id };
    } catch (err) {
      return isStaffDirectoryConflictError(err) ? 'duplicate' : 'blocked';
    }
  };

  const handleUpdateManagerStatus = useCallback((managerId: string, status: AdminStaffDirectoryManager['status']) => {
    if (updateMutation.isPending) return;
    const apiStatus = status === 'Suspended' ? 'SUSPENDED' : status === 'Deactivated' ? 'DEACTIVATED' : 'ACTIVE';
    updateMutation.mutate({ managerId, status, apiStatus, idempotencyKey: resolveIdempotencyKey(updateKeyRef, `${managerId}:${apiStatus}`) });
  }, [updateMutation]);

  const handleResetStaffPassword = useCallback((managerId: string, payload: AdminStaffResetPasswordPayload) => {
    if (resetPasswordMutation.isPending) return Promise.reject(new Error('Request already in progress'));
    const sig = JSON.stringify({ managerId, mode: payload.mode, requirePasswordChange: payload.requirePasswordChange, pwHash: hashSecretForFingerprint(payload.password ?? '') });
    return resetPasswordMutation.mutateAsync({ managerId, payload, idempotencyKey: resolveIdempotencyKey(resetPasswordKeyRef, sig) });
  }, [resetPasswordMutation]);

  const handleDeleteStaff = useCallback(async (managerId: string) => {
    if (deleteMutation.isPending) return;
    await deleteMutation.mutateAsync({ managerId, idempotencyKey: resolveIdempotencyKey(deleteKeyRef, managerId) });
  }, [deleteMutation]);

  const handleEditStaffProfile = useCallback(async (managerId: string, payload: { name: string; phone: string; roleLabel?: string; baseSalaryMinor?: string; currency?: string; bankDetails?: { bankName?: string; accountNoMasked?: string; ifsc?: string } }): Promise<boolean> => {
    setIsSavingProfile(true);
    try {
      await updateAdminStaffMember(managerId, payload, resolveIdempotencyKey(updateKeyRef, JSON.stringify({ op: 'EDIT', managerId, ...payload })));
      updateKeyRef.current = null;
      await invalidateAll();
      toast.success('Staff profile updated.', { id: 'admin-staff-directory-profile-updated' });
      return true;
    } catch (err) {
      toast.error(fmtErr(err, 'STATUS_UPDATE_ERROR'), { id: 'admin-staff-directory-profile-error' });
      return false;
    } finally { setIsSavingProfile(false); }
  }, [fmtErr, invalidateAll]);
  const handleUploadStaffPhoto = useCallback(async (staffId: string, file: File): Promise<boolean> => {
    try {
      const sig = `PHOTO:${staffId}:${file.name}:${file.size}:${file.lastModified}`;
      await uploadAdminStaffPhoto(staffId, file, resolveIdempotencyKey(photoKeyRef, sig));
      photoKeyRef.current = null;
      await invalidateAll();
      toast.success(t.has('PHOTO_UPLOAD_SUCCESS') ? t('PHOTO_UPLOAD_SUCCESS') : 'Profile photo uploaded.', { id: 'admin-staff-directory-photo-uploaded' });
      return true;
    } catch (err) {
      toast.error(fmtErr(err, 'STATUS_UPDATE_ERROR'), { id: 'admin-staff-directory-photo-error' });
      return false;
    }
  }, [fmtErr, invalidateAll, t]);
  return { handleAddManager, handleUpdateManagerStatus, handleEditStaffProfile, handleUploadStaffPhoto, isSavingProfile, handleResetStaffPassword, isResettingPassword: resetPasswordMutation.isPending, handleDeleteStaff, isDeleting: deleteMutation.isPending };
}
