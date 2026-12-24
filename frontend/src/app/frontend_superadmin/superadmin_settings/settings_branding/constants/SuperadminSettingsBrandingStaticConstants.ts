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
  primary: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
  ghost: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl font-semibold border border-border bg-primary-subtle text-primary-text hover:bg-primary hover:text-on-primary motion-safe:transition-all cursor-pointer',
  destructive: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl font-bold bg-danger hover:brightness-110 text-on-danger motion-safe:transition-all shadow-sm cursor-pointer',
  secondary: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl font-semibold border border-border bg-surface text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer',
  link: 'text-purple-text underline-offset-4 hover:underline text-xs sm:text-sm font-medium cursor-pointer',
};

export interface SuperadminSettingsBrandingThemePreset {
  name: string;
  dot: string;
  primary: string;
  accent: string;
}

export const SUPERADMIN_SETTINGS_BRANDING_THEME_PRESETS: readonly SuperadminSettingsBrandingThemePreset[] = [
  { name: 'Imperial Gold', primary: '#FACC15', accent: '#CA8A04', dot: 'bg-warning' },
  { name: 'Royal Indigo', primary: '#6366F1', accent: '#4F46E5', dot: 'bg-primary' },
  { name: 'Emerald Mint', primary: '#10B981', accent: '#059669', dot: 'bg-success' },
  { name: 'Crimson Rose', primary: '#F43F5E', accent: '#E11D48', dot: 'bg-danger' },
  { name: 'Cyber Violet', primary: '#8B5CF6', accent: '#7C3AED', dot: 'bg-purple-text' },
];
