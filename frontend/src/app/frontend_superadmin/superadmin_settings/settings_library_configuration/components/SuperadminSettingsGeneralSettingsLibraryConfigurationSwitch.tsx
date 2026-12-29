'use client';
/** Responsibility: Superadmin System Switch; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { SuperadminSystemClassNameUtilities as cn } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/utils/SuperadminSettingsGeneralSettingsLibraryConfigurationClassNameUtilities';
import type { SuperadminSystemSwitchProps } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/types/SuperadminSettingsGeneralSettingsLibraryConfigurationSwitchComponentTypes';

/**
 * Performs the superadmin settings general settings library configuration switch operation within settings general; inputs and outputs follow the declared TypeScript contract.
 * @param parameter Input required by the declared feature contract. Declared type: SuperadminSystemSwitchProps.
 */
export function SuperadminSettingsGeneralSettingsLibraryConfigurationSwitch({ checked, onCheckedChange, disabled, id, className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy, title, 'data-testid': dataTestId }: SuperadminSystemSwitchProps) {
  return <button type="button" role="switch" id={id} aria-checked={checked} disabled={disabled} onClick={() => onCheckedChange(!checked)} className={cn('inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50', checked ? 'bg-primary border-primary' : 'bg-surface border-border', className)} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy} title={title} data-testid={dataTestId}><span className={cn('block h-4 w-4 rounded-full shadow-sm motion-safe:transition-transform', checked ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-text-secondary')} aria-hidden="true" /></button>;
}
