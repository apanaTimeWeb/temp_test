// FLOW: Feature consumers -> superadmin_settings/settings_general/constants/SuperadminSettingsGeneralConstants.ts -> typed constants -> component/hook/config behavior.
/** Responsibility: Superadmin Settings Constants; centralizes stable module-owned options and configuration for all 11 Global Settings areas. */
import {
  Globe,
  ShieldCheck,
  ShieldAlert,
  Building2,
  FileCheck,
  HardDrive,
  Database,
  CreditCard,
  Sliders,
  Landmark,
} from 'lucide-react';

export const SUPERADMIN_SETTINGS_TABS = [
  { name: 'General', labelKey: 'COPY.TAB_GENERAL', icon: Globe },
  { name: 'Permissions', labelKey: 'COPY.TAB_PERMISSIONS', icon: ShieldCheck },
  { name: 'Maintenance Mode', labelKey: 'COPY.TAB_MAINTENANCE_MODE', icon: ShieldAlert },
] as const;

export const SETTINGS_SECTION_PILLS = [
  { id: 'all', label: 'All Settings', icon: Sliders },
  { id: 'platform_regional', label: 'Platform & Regional', icon: Globe },
  { id: 'gst_tax', label: 'GST & Tax', icon: Landmark },
  { id: 'branch_defaults', label: 'Branch Settings', icon: Building2 },
  { id: 'security_policies', label: 'Password & MFA', icon: ShieldCheck },
  { id: 'upload_restrictions', label: 'Upload Restrictions', icon: HardDrive },
  { id: 'maintenance_mode', label: 'Maintenance Mode', icon: ShieldAlert },
  { id: 'data_retention', label: 'Data Retention', icon: Database },
  { id: 'subscription_grace', label: 'Subscription & Grace', icon: CreditCard },
] as const;

export type SettingsSectionId = typeof SETTINGS_SECTION_PILLS[number]['id'];

export const AVAILABLE_TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST +05:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT -05:00)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST +00:00)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST +04:00)' },
] as const;

export const AVAILABLE_LANGUAGES = [
  { code: 'en', name: 'English (US/UK)', flag: '🇺🇸' },
  { code: 'hi', name: 'Hindi (हिन्दी)', flag: '🇮🇳' },
  { code: 'fr', name: 'French (Français)', flag: '🇫🇷' },
  { code: 'es', name: 'Spanish (Español)', flag: '🇪🇸' },
  { code: 'de', name: 'German (Deutsch)', flag: '🇩🇪' },
  { code: 'ar', name: 'Arabic (العربية)', flag: '🇦🇪' },
  { code: 'nl', name: 'Dutch (Nederlands)', flag: '🇳🇱' },
] as const;

export const AVAILABLE_CURRENCIES = [
  { code: 'INR (₹)', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD ($)', symbol: '$', name: 'US Dollar' },
  { code: 'AED (د.إ)', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'EUR (€)', symbol: '€', name: 'Euro' },
  { code: 'GBP (£)', symbol: '£', name: 'British Pound' },
] as const;

export const MFA_ENFORCEMENT_OPTIONS = [
  { value: 'DISABLED', label: 'Disabled (Password Only)' },
  { value: 'OPTIONAL', label: 'Optional (User Configurable)' },
  { value: 'SUPERADMIN_ONLY', label: 'SuperAdmin Only (Recommended)' },
  { value: 'ALL_ADMINS', label: 'All Administrators (Strict)' },
] as const;

export const BACKUP_SCHEDULE_OPTIONS = [
  { value: 'HOURLY', label: 'Hourly Snapshots (Mission Critical)' },
  { value: 'DAILY', label: 'Daily at 02:00 AM UTC (Recommended)' },
  { value: 'WEEKLY', label: 'Weekly Consolidated Archive' },
] as const;

export const POPULAR_FILE_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.xlsx',
  '.csv',
] as const;

export const INDIAN_GST_STATES_AND_UTS = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Manipur', code: '14' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Mizoram', code: '15' },
  { name: 'Nagaland', code: '13' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Sikkim', code: '11' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Tripura', code: '16' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' },
  { name: 'Andaman and Nicobar Islands', code: '35' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', code: '26' },
  { name: 'Delhi', code: '07' },
  { name: 'Jammu and Kashmir', code: '01' },
  { name: 'Ladakh', code: '38' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Puducherry', code: '34' },
] as const;
