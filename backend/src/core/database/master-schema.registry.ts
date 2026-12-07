// RESPONSIBILITY: Explicitly register the approved core MASTER_DB cohort; never discover tenant migrations by glob.
import { CoreUsersEntity } from '../identity/repositories/core-users.entity.js';
import { CoreLibrariesEntity } from '../tenant-registry/repositories/core-libraries.entity.js';
import { CoreTenantDatabaseRegistriesEntity } from '../tenant-registry/repositories/core-tenant-database-registries.entity.js';
import { CoreTenantProvisioningAttemptsEntity } from '../tenant-registry/repositories/core-tenant-provisioning-attempts.entity.js';
import { CoreRolesEntity } from '../authorization/repositories/core-roles.entity.js';
import { CorePermissionsEntity } from '../authorization/repositories/core-permissions.entity.js';
import { CorePermissionRoleAssignmentsEntity } from '../authorization/repositories/core-permission-role-assignments.entity.js';
import { CoreRoleUserAssignmentsEntity } from '../authorization/repositories/core-role-user-assignments.entity.js';
import { CoreUserSessionsEntity } from '../identity/repositories/core-user-sessions.entity.js';
import { CoreUserLoginAttemptsEntity } from '../identity/repositories/core-user-login-attempts.entity.js';
import { CoreUserMfaEnrollmentsEntity } from '../identity/repositories/core-user-mfa-enrollments.entity.js';
import { CoreUserInvitationsEntity } from '../identity/repositories/core-user-invitations.entity.js';
import { CoreAuditLogsEntity } from '../audit/repositories/core-audit-logs.entity.js';
import { CoreEventsLogEntity } from '../event-infrastructure/repositories/core-events-log.entity.js';
import { CoreOutboxEventsEntity } from '../event-infrastructure/repositories/core-outbox-events.entity.js';
import { CoreIdempotencyKeysEntity } from '../idempotency/repositories/core-idempotency-keys.entity.js';
import { CorePasswordResetOtpEntity } from '../identity/repositories/core-password-reset-otps.entity.js';
import { CorePublicAuthRegistrationEntity } from '../identity/repositories/core-public-auth-registrations.entity.js';
import { CoreIdentityCreateGlobalUsers1796474027874 } from '../identity/migrations/master/1796474027874-CoreIdentity-CreateGlobalUsers.js';
import { CoreTenantRegistryCreateLibraryRegistry1796474027880 } from '../tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.js';
import { CoreAuthorizationCreateRolePermissionAssignments1796474027886 } from '../authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.js';
import { CoreIdentityCreateIdentitySecurityRecords1796474027892 } from '../identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.js';
import { CoreAuditCreateAuditRecords1796474027898 } from '../audit/migrations/master/1796474027898-CoreAudit-CreateAuditRecords.js';
import { CoreEventInfrastructureCreateEventsAndOutbox1796474027905 } from '../event-infrastructure/migrations/master/1796474027905-CoreEventInfrastructure-CreateEventsAndOutbox.js';
import { CoreIdempotencyCreateDurableIdempotency1796474027911 } from '../idempotency/migrations/master/1796474027911-CoreIdempotency-CreateDurableIdempotency.js';

import { CoreAuditAddChangeEvidence1796478000000 } from '../audit/migrations/master/1796478000000-CoreAudit-AddChangeEvidence.js';
import { CoreIdentityAddSessionClientMetadata1796479600001 } from '../identity/migrations/master/1796479600001-CoreIdentity-AddSessionClientMetadata.js';
import { CoreAuditAddDeviceAndDetail1796479600002 } from '../audit/migrations/master/1796479600002-CoreAudit-AddDeviceAndDetail.js';
import { CoreTenantRegistryAddLibraryUiAndIndexes1796479600003 } from '../tenant-registry/migrations/master/1796479600003-CoreTenantRegistry-AddLibraryUiAndIndexes.js';
import { CoreIdentityAddUserLockAndSessionIndex1796479600011 } from '../identity/migrations/master/1796479600011-CoreIdentity-AddUserLockAndSessionIndex.js';
import { CoreAuditAddQueryIndexes1796479600012 } from '../audit/migrations/master/1796479600012-CoreAudit-AddQueryIndexes.js';
import { CoreEventInfrastructureAddOutboxPollIndex1796479600013 } from '../event-infrastructure/migrations/master/1796479600013-CoreEventInfrastructure-AddOutboxPollIndex.js';
import { CoreIdempotencyAddExpiryIndex1796479600014 } from '../idempotency/migrations/master/1796479600014-CoreIdempotency-AddExpiryIndex.js';
import { CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001 } from '../identity/migrations/master/1796479700001-CoreIdentity-CreatePasswordResetOtpsAndRegistrations.js';

export const MASTER_CORE_ENTITIES = [
  CoreUsersEntity,
  CoreLibrariesEntity,
  CoreTenantDatabaseRegistriesEntity,
  CoreTenantProvisioningAttemptsEntity,
  CoreRolesEntity,
  CorePermissionsEntity,
  CorePermissionRoleAssignmentsEntity,
  CoreRoleUserAssignmentsEntity,
  CoreUserSessionsEntity,
  CoreUserLoginAttemptsEntity,
  CoreUserMfaEnrollmentsEntity,
  CoreUserInvitationsEntity,
  CoreAuditLogsEntity,
  CoreEventsLogEntity,
  CoreOutboxEventsEntity,
  CoreIdempotencyKeysEntity,
  CorePasswordResetOtpEntity,
  CorePublicAuthRegistrationEntity,
];
export const MASTER_CORE_MIGRATIONS = [
  CoreIdentityCreateGlobalUsers1796474027874,
  CoreTenantRegistryCreateLibraryRegistry1796474027880,
  CoreAuthorizationCreateRolePermissionAssignments1796474027886,
  CoreIdentityCreateIdentitySecurityRecords1796474027892,
  CoreAuditCreateAuditRecords1796474027898,
  CoreEventInfrastructureCreateEventsAndOutbox1796474027905,
  CoreIdempotencyCreateDurableIdempotency1796474027911,
  CoreAuditAddChangeEvidence1796478000000,
  CoreIdentityAddSessionClientMetadata1796479600001,
  CoreAuditAddDeviceAndDetail1796479600002,
  CoreTenantRegistryAddLibraryUiAndIndexes1796479600003,
  CoreIdentityAddUserLockAndSessionIndex1796479600011,
  CoreAuditAddQueryIndexes1796479600012,
  CoreEventInfrastructureAddOutboxPollIndex1796479600013,
  CoreIdempotencyAddExpiryIndex1796479600014,
  CoreIdentityCreatePasswordResetOtpsAndRegistrations1796479700001,
];
