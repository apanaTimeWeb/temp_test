// RESPONSIBILITY: Define stable module-owned constants for libraries profile configuration; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_libraries/libraries_profile_configuration/constants/SuperadminLibrariesProfileConfigurationStaticConstants.ts -> typed constants -> component/hook/config behavior.



/** Static module-owned options/status mapping extracted from SuperadminLibrariesProfileConfigurationButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_SIZE = {
  sm: 'sys-btn--sm px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'px-4 py-2 text-sm gap-2 rounded-xl',
  lg: 'sys-btn--lg px-5 py-2.5 text-base gap-2.5 rounded-xl',
  icon: 'sys-btn--icon p-2 text-sm aspect-square rounded-xl',
};

/** Static module-owned options/status mapping extracted from SuperadminLibrariesProfileConfigurationButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_VARIANT = {
  primary: 'sys-btn-primary bg-primary hover:bg-primary-hover text-on-primary shadow-card cursor-pointer',
  ghost: 'sys-btn-ghost border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover cursor-pointer',
  destructive: 'sys-btn-danger border border-border bg-danger-bg text-danger-text hover:bg-danger hover:text-on-danger cursor-pointer',
  secondary: 'sys-btn-ghost border border-border bg-card hover:bg-surface-hover text-text-primary cursor-pointer',
  link: 'sys-btn-link text-primary-text hover:underline underline-offset-4 cursor-pointer',
};
