import { MANAGER_BRANCH_INFO_DEMO_DRAFT } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.demo_data';
import { managerBranchInfoDraftSchema,type ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

const EMPTY_BRANCH_INFO_DRAFT: ManagerSettingsBranchInfoDraft = {
  branchName: '',
  branchCode: '',
  address: '',
  phone: '',
  email: '',
  managerName: '',
  workingHours: '',
  libraryLogo: '',
  establishmentDate: '',
  libraryType: '',
  totalSeatingCapacity: '',
  totalFloors: '',
  totalShifts: '',
  timezone: '',
  currency: 'INR (₹)',
  supportPhone: '',
  supportEmail: '',
  profileCreatedDate: '',
  lastUpdatedDate: '',
  wifiSsid: '',
  wifiPassword: '',
  wifiSecurity: 'WPA',
  wifiFrequency: '',
  wifiInstructions: '',
};

/** Encapsulates the branch info form, live backend loading, and validation state. */
export function useManagerBranchInfoForm() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [isDraftValidated, setIsDraftValidated] = useState(false);
  const { register, watch, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ManagerSettingsBranchInfoDraft>({
    resolver: zodResolver(managerBranchInfoDraftSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: isDemoMode ? MANAGER_BRANCH_INFO_DEMO_DRAFT : EMPTY_BRANCH_INFO_DRAFT,
  });

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void apiFetch<Partial<ManagerSettingsBranchInfoDraft>>('/api/v1/manager/settings/branch-info', { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !res.data || typeof res.data !== 'object') return;
        reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...res.data });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isDemoMode, reset]);

  const branchData = watch();
  const onValidateLocalDraft = handleSubmit(async (data) => {
    if (!isDemoMode) {
      try {
        await apiFetch('/api/v1/manager/settings/branch-info', {
          method: 'PATCH',
          headers: { 'Idempotency-Key': createIdempotencyKey() },
          body: JSON.stringify({
            branchId: String((data as { branchId?: string }).branchId || '00000000-0000-4000-8000-000000000020'),
            timingLabel: data.workingHours || undefined,
            supportPhone: data.supportPhone || undefined,
            supportEmail: data.supportEmail || undefined,
            wifiSsid: data.wifiSsid || undefined,
            wifiPassword: data.wifiPassword || undefined,
            wifiSecurity: data.wifiSecurity || undefined,
            wifiFrequency: data.wifiFrequency || undefined,
            wifiInstructions: data.wifiInstructions || undefined,
          }),
        });
        toast.success('Branch settings updated successfully.');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update branch settings');
        return;
      }
    }
    setIsDraftValidated(true);
  });

  return { register, errors, isDirty, isDraftValidated, branchData, onValidateLocalDraft };
}
