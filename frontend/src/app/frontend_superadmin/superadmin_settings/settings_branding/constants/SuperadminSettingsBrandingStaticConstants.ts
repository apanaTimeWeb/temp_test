// RESPONSIBILITY: Define stable module-owned constants for settings branding; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_settings/settings_branding/constants/SuperadminSettingsBrandingStaticConstants.ts -> typed constants -> component/hook/config behavior.

/** Static module-owned options/status mapping extracted from SuperadminSettingsBrandingPageClient.tsx. */
export const SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS = {
  libraryName: 'Library OS',
  tagline: 'Your Knowledge Hub',
};

/** Static module-owned options/status mapping extracted from SuperadminSettingsBrandingButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_SIZE = {
  sm: 'sys-btn--sm px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-xs sm:text-sm',
  lg: 'sys-btn--lg px-5 py-3 text-sm sm:text-base',
  icon: 'sys-btn--icon p-2.5',
};

/** Static module-owned options/status mapping extracted from SuperadminSettingsBrandingButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_VARIANT = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all shadow-card disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl font-semibold border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer',
  destructive: 'inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-danger hover:bg-danger/90 text-on-danger motion-safe:transition-all shadow-card cursor-pointer',
  secondary: 'inline-flex items-center justify-center gap-2 rounded-xl font-semibold border border-border bg-surface text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer',
  link: 'text-purple-text underline-offset-4 hover:underline text-xs sm:text-sm font-medium cursor-pointer',
};
