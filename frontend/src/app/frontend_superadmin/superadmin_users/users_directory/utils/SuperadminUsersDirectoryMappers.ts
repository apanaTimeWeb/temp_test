// RESPONSIBILITY: Pure payload builders for users_directory create and update mutations.
import type { SuperadminUsersFormValues } from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';

export function buildCreateDirectoryUserPayload(formData: SuperadminUsersFormValues): Record<string, unknown> {
  return {
    name: formData.name,
    username: formData.username || formData.email.split('@')[0],
    email: formData.email,
    role: formData.role,
    ...(formData.libraryId ? { libraryId: formData.libraryId } : {}),
    branch: formData.branch || 'Headquarters Central',
    twoFactor: Boolean(formData.twoFactor ?? false),
    ...(formData.password ? { password: formData.password } : {}),
  };
}

export function buildUpdateDirectoryUserPayload(formData: SuperadminUsersFormValues): Record<string, unknown> {
  return {
    name: formData.name,
    username: formData.username,
    email: formData.email,
    role: formData.role,
    branch: formData.branch,
    twoFactor: Boolean(formData.twoFactor ?? false),
  };
}
