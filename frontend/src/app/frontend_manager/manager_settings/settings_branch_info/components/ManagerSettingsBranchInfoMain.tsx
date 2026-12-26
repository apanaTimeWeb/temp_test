'use client';
// RESPONSIBILITY: Provide the page entry component for settings_branch_info wrapped in an ErrorBoundary.

import { ManagerSettingsBranchInfoErrorBoundary } from '@/app/frontend_manager/manager_settings/settings_branch_info/components/ManagerSettingsBranchInfoErrorBoundary';
import ManagerSettingsBranchInfoPage from '@/app/frontend_manager/manager_settings/settings_branch_info/components/manager_settings_branch_info_views/ManagerSettingsBranchInfoPage';

export function ManagerSettingsBranchInfoMain() {
  return (
    <ManagerSettingsBranchInfoErrorBoundary>
      <ManagerSettingsBranchInfoPage />
    </ManagerSettingsBranchInfoErrorBoundary>
  );
}
