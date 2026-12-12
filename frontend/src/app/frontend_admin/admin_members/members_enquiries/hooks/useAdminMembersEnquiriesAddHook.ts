'use client';

import {
  createAdminEnquiry,
  fetchAdminEnquiryStaffOptions,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_MEMBERS_ENQUIRIES_DEMO_STAFF } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.demo_data';
import { addEnquiry } from '@/app/frontend_admin/admin_members/members_enquiries/hooks/useAdminMembersEnquiriesPage';
import type { AddEnquiryFormData } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminMembersEnquiriesAddHook(isDemoMode: boolean) {
  const [liveStaff, setLiveStaff] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminEnquiryStaffOptions()
      .then((items) => {
        if (active) setLiveStaff(items);
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load staff options', { id: 'admin-enquiries-staff-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const submitEnquiry = async (
    formData: AddEnquiryFormData,
    targetBranchId: string | undefined,
    selectedBranchName: string | undefined,
    failLabel: string
  ): Promise<boolean> => {
    if (!isDemoMode) {
      if (!targetBranchId) {
        toast.error(failLabel, { id: 'admin_members-members_enquiries-components-AdminMembersEnquiriesAddPage-save-error' });
        return false;
      }
      await createAdminEnquiry({
        branchId: targetBranchId,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        preferredShift: formData.preferredShift || 'Morning',
        source: formData.source || undefined,
        handledBy: formData.handledBy || 'Admin',
        notes: formData.notes?.trim() || undefined,
        enquiryDate: new Date().toISOString().slice(0, 10),
      });
      return true;
    }
    addEnquiry({
      name: formData.name,
      phone: formData.phone,
      shift: formData.preferredShift || 'Morning',
      status: 'New',
      source: formData.source || undefined,
      notes: formData.notes?.trim() || undefined,
      handledBy: formData.handledBy || 'Admin',
      preferredBranch: formData.preferredBranch || selectedBranchName || 'Downtown Central',
    });
    return true;
  };

  return {
    staffList: isDemoMode ? ADMIN_MEMBERS_ENQUIRIES_DEMO_STAFF : liveStaff,
    submitEnquiry,
  };
}
