/** Responsibility: SuperadminSettingsBrandingCard; module-owned presentation component for settings_branding. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSettingsBrandingCard formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */

import { SuperadminSystemClassNameUtilities as cn } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingClassNameUtilities';
import type { SuperadminSystemCardProps } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/types/SuperadminSettingsBrandingCardComponentTypes';

/**
 * Performs the superadmin settings branding card operation within settings branding; inputs and outputs follow the declared TypeScript contract.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminSystemCardProps.
 */
export function SuperadminSettingsBrandingCard({ children, className }: SuperadminSystemCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 motion-safe:transition-all motion-safe:duration-200 hover:border-border-focus overflow-hidden relative',
        className
      )}
    >
      {children}
    </div>
  );
}
