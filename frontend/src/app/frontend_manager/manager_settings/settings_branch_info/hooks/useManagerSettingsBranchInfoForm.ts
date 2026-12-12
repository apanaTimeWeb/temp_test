import {
  fetchManagerBranchInfo,
  updateManagerBranchInfo,
} from '@/app/frontend_manager/manager_settings/settings_branch_info/api/manager_settings_branch_info.api';
import { MANAGER_BRANCH_INFO_DEMO_DRAFT } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.demo_data';
import { DEFAULT_BRANCH_CURRENCY } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import { managerBranchInfoDraftSchema, type ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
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
  currency: DEFAULT_BRANCH_CURRENCY,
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
    void fetchManagerBranchInfo()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.error || 'Failed to load branch settings', { id: 'branch-info-fetch-error' });
          return;
        }
        if (res.data && typeof res.data === 'object') {
          reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...res.data });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load branch settings', { id: 'branch-info-fetch-error' });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, reset]);

  const branchData = watch();
  const onValidateLocalDraft = handleSubmit(async (data) => {
    if (!isDemoMode) {
      try {
        const res = await updateManagerBranchInfo({
          branchId: String((data as { branchId?: string }).branchId || '00000000-0000-4000-8000-000000000020'),
          timingLabel: data.workingHours || undefined,
          supportPhone: data.supportPhone || undefined,
          supportEmail: data.supportEmail || undefined,
          wifiSsid: data.wifiSsid || undefined,
          wifiPassword: data.wifiPassword || undefined,
          wifiSecurity: data.wifiSecurity || undefined,
          wifiFrequency: data.wifiFrequency || undefined,
          wifiInstructions: data.wifiInstructions || undefined,
        });
        if (!res.success) {
          toast.error(res.error || 'Failed to update branch settings', { id: 'branch-info-save-error' });
          return;
        }
        const fresh = await fetchManagerBranchInfo();
        if (fresh.success && fresh.data && typeof fresh.data === 'object') {
          reset({ ...EMPTY_BRANCH_INFO_DRAFT, ...fresh.data });
        }
        toast.success('Branch settings updated successfully.', { id: 'branch-info-save-success' });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update branch settings', { id: 'branch-info-save-error' });
        return;
      }
    }
    setIsDraftValidated(true);
  });

  return { register, errors, isDirty, isDraftValidated, branchData, onValidateLocalDraft };
}
