'use client';
/** Responsibility: SuperadminSettingsBrandingLabel; provide a feature-local, explicitly typed UI primitive and avoid hidden business, persistence, or network behavior. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSettingsBrandingLabel formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { forwardRef } from 'react';
import { SuperadminSystemClassNameUtilities as cn } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingClassNameUtilities';
import type { SuperadminSettingsBrandingLabelProps } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/types/SuperadminSettingsBrandingLabelComponentTypes';

export const SuperadminSettingsBrandingLabel = forwardRef<HTMLLabelElement, SuperadminSettingsBrandingLabelProps>(
  ({ className, htmlFor, id, title, onClick, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy, 'data-testid': dataTestId, children }, ref) => (
    <label
      ref={ref}
      htmlFor={htmlFor}
      id={id}
      title={title}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      data-testid={dataTestId}
      className={cn('block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5', className)}
    >
      {children}
    </label>
  ),
);
SuperadminSettingsBrandingLabel.displayName = 'SuperadminSettingsBrandingLabel';
