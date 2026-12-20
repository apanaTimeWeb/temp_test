'use client';
// DATA FLOW: AdminMembersEnquiriesAddPage -> useAdminMembersEnquiriesAddHook -> admin_members_enquiries_api -> backend.

import { ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import { createAdminEnquiry } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import {
  fetchAdminEnquiryShiftOptions,
  fetchAdminEnquiryStaffOptions,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_options.api';
import type { AddEnquiryFormData } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export function useAdminMembersEnquiriesAddHook() {
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId } = useAdminBranch();
  const createKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );

  const staffQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.staff(scope),
    queryFn: () => fetchAdminEnquiryStaffOptions(selectedBranchId),
  });

  const shiftsQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.shifts(scope),
    queryFn: () => fetchAdminEnquiryShiftOptions(selectedBranchId),
  });

  const createMutation = useMutation({
    mutationFn: (vars: {
      payload: {
        branchId: string;
        name: string;
        phone: string;
        preferredShift?: string;
        source?: string;
        handledBy?: string;
        notes?: string;
        enquiryDate?: string;
      };
      idempotencyKey: string;
    }) => createAdminEnquiry(vars.payload, vars.idempotencyKey),
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.lists() });
    },
  });

  const submitEnquiry = async (
    formData: AddEnquiryFormData,
    targetBranchId: string | undefined,
    _selectedBranchName: string | undefined,
    failLabel: string
  ): Promise<boolean> => {
    if (!targetBranchId) {
      toast.error(failLabel, { id: 'admin_members-members_enquiries-components-AdminMembersEnquiriesAddPage-save-error' });
      return false;
    }
    const payload = {
      branchId: targetBranchId,
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      preferredShift: formData.preferredShift || undefined,
      source: formData.source || undefined,
      handledBy: formData.handledBy || undefined,
      notes: formData.notes?.trim() || undefined,
      enquiryDate: (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })(),
    };
    const sig = JSON.stringify({ op: 'CREATE', payload });
    if (createKeyRef.current?.sig !== sig) createKeyRef.current = { sig, key: createIdempotencyKey() };
    await createMutation.mutateAsync({ payload, idempotencyKey: createKeyRef.current.key });
    return true;
  };

  return {
    staffList: staffQuery.data ?? [],
    staffQuery,
    shiftList: shiftsQuery.data ?? [],
    shiftsQuery,
    submitEnquiry,
    isSubmitting: createMutation.isPending,
  };
}
