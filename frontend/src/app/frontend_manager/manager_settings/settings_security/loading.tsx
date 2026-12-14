import { ManagerSettingsSecurityLoadingState } from '@/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoadingState';

/** Feature-owned loading boundary for asynchronous page transitions. */
export default function ManagerFeatureLoading() {
  return <ManagerSettingsSecurityLoadingState />;
}
