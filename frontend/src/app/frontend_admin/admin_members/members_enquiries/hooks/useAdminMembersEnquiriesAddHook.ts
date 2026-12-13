'use client';
// DATA FLOW: AdminMembersEnquiriesAddPage -> useAdminMembersEnquiriesAddHook -> admin_members_enquiries_api -> backend.

import {
  createAdminEnquiry,
  fetchAdminEnquiryStaffOptions,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import type { AddEnquiryFormData } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminMembersEnquiriesAddHook() {
  const [liveStaff, setLiveStaff] = useState<Array<{ id: string; name: string }>>([]);

  // Effect contract: fetch live staff options on mount; cleanup prevents stale state updates.
  useEffect(() => {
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
  }, []);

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
  };

  return {
    staffList: liveStaff,
    submitEnquiry,
  };
}
