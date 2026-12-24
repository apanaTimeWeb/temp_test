// RESPONSIBILITY: Pure mapping and formatting helpers for libraries_profile_configuration forms.
import type {
  LibraryProfileRecord,
  SuperadminSystemProfileFormValues,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

export const EMPTY_PROFILE_DEFAULTS: SuperadminSystemProfileFormValues = {
  fullName: '',
  email: '',
  phone: '',
};

export function computeProfileInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function toProfileFormValues(record: LibraryProfileRecord): SuperadminSystemProfileFormValues {
  return {
    fullName: record.fullName,
    email: record.email,
    phone: record.phone ?? '',
  };
}

export function buildProfileUpdatePayload(data: SuperadminSystemProfileFormValues): SuperadminSystemProfileFormValues {
  return {
    fullName: data.fullName.trim(),
    email: data.email.trim(),
    phone: (data.phone ?? '').trim(),
  };
}
