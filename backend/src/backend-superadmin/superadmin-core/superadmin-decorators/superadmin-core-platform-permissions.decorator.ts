// RESPONSIBILITY: Metadata decorator declaring required platform-level permissions for superadmin endpoints.
// FLOW: Controller -> SetMetadata -> SuperadminPlatformScopeGuard

import { SetMetadata } from '@nestjs/common';

export const SUPERADMIN_PLATFORM_PERMISSIONS_KEY = 'superadmin_platform_permissions';
export const PlatformPermissions = (...permissions: string[]) =>
  SetMetadata(SUPERADMIN_PLATFORM_PERMISSIONS_KEY, permissions);
