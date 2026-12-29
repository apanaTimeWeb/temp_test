// RESPONSIBILITY: Define stable module-owned constants for settings library configuration; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_settings/settings_library_configuration/constants/SuperadminSettingsGeneralSettingsLibraryConfigurationStaticConstants.ts -> typed constants -> component/hook/config behavior.


import { Palette, AlertCircle, Zap, CreditCard, Bell, Globe } from 'lucide-react';
/** Static module-owned options/status mapping extracted from SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx. */
export const SUPERADMIN_SYSTEM_SETTINGS_CATEGORIES = [
  { id: 'branding',     labelKey: 'COPY.BRANDING',         icon: Palette     },
  { id: 'late-fee',     labelKey: 'COPY.LATE_FEE_RULES',    icon: AlertCircle },
  { id: 'auto-suspend', labelKey: 'COPY.AUTO_SUSPEND_RULES',icon: Zap         },
  { id: 'upi',          labelKey: 'COPY.UPI_PAYMENT',     icon: CreditCard  },
  { id: 'notifications',labelKey: 'COPY.NOTIFICATIONS',     icon: Bell        },
  { id: 'general',      labelKey: 'COPY.GENERAL',           icon: Globe       },
];


/** Static module-owned options/status mapping extracted from SuperadminSettingsGeneralSettingsLibraryConfigurationButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_SIZE = {
  sm: 'min-h-9 px-3 py-1.5 text-xs',
  md: 'min-h-11 px-4 py-2 text-xs',
  lg: 'min-h-12 px-6 py-3 text-sm',
  icon: 'h-11 w-11 p-0',
};


/** Static module-owned options/status mapping extracted from SuperadminSettingsGeneralSettingsLibraryConfigurationButton.tsx. */
export const SUPERADMIN_SYSTEM_BUTTON_VARIANT = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary font-semibold hover:bg-primary-hover motion-safe:transition-colors shadow-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface text-text-primary font-semibold hover:bg-card motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
  destructive: 'inline-flex items-center justify-center gap-2 rounded-xl bg-danger-bg border border-danger text-danger-text font-semibold hover:opacity-90 motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
  secondary: 'inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface text-text-primary font-semibold hover:bg-card motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
  link: 'inline-flex items-center justify-center gap-1.5 text-primary-text underline-offset-4 hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed',
};

export const INITIAL_LIBRARY_CONFIGURATION_VALUES = {
  appName: 'Library OS',
  primaryColor: '#4f46e5',
  secondaryColor: '#0ea5e9',
  logoUrl: null as string | null,
  logoFileName: null as string | null,
  gracePeriod: 5,
  penaltyPerDay: 50,
  enableLateFees: true,
  daysBefore: 10,
  enableAutoSuspend: true,
  enableAutoRestore: true,
  upiId: '',
  upiQrUrl: null as string | null,
  upiQrFileName: null as string | null,
  acceptCash: true,
  acceptUpi: true,
  acceptCard: false,
  acceptBank: false,
  notificationsEnabled: true,
  notificationChannel: 'EMAIL' as 'EMAIL' | 'SMS' | 'WHATSAPP',
  notificationSenderId: '',
  libraryName: 'Library OS',
  libraryTimezone: 'Asia/Kolkata (IST)',
  libraryCurrency: 'INR (₹)',
};
