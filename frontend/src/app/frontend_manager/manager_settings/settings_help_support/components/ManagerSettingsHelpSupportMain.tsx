'use client';
// RESPONSIBILITY: Provide the page entry component for settings_help_support wrapped in an ErrorBoundary.

import { ManagerSettingsHelpSupportErrorBoundary } from '@/app/frontend_manager/manager_settings/settings_help_support/components/ManagerSettingsHelpSupportErrorBoundary';
import ManagerSettingsHelpSupportPage from '@/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportPage';

export function ManagerSettingsHelpSupportMain() {
  return (
    <ManagerSettingsHelpSupportErrorBoundary>
      <ManagerSettingsHelpSupportPage />
    </ManagerSettingsHelpSupportErrorBoundary>
  );
}
