// RESPONSIBILITY: Explicitly register the approved core MASTER_DB cohort; never discover tenant migrations by glob.
import { UsersEntity } from '../identity/repositories/core-users.entity.js';
import { LibrariesEntity } from '../tenant-registry/repositories/core-libraries.entity.js';
import { TenantDatabaseRegistriesEntity } from '../tenant-registry/repositories/core-tenant-database-registries.entity.js';
import { TenantProvisioningAttemptsEntity } from '../tenant-registry/repositories/core-tenant-provisioning-attempts.entity.js';
import { RolesEntity } from '../authorization/repositories/core-roles.entity.js';
import { PermissionsEntity } from '../authorization/repositories/core-permissions.entity.js';
import { PermissionRoleAssignmentsEntity } from '../authorization/repositories/core-permission-role-assignments.entity.js';
import { RoleUserAssignmentsEntity } from '../authorization/repositories/core-role-user-assignments.entity.js';
import { UserSessionsEntity } from '../identity/repositories/core-user-sessions.entity.js';
import { UserLoginAttemptsEntity } from '../identity/repositories/core-user-login-attempts.entity.js';
import { UserMfaEnrollmentsEntity } from '../identity/repositories/core-user-mfa-enrollments.entity.js';
import { UserInvitationsEntity } from '../identity/repositories/core-user-invitations.entity.js';
import { AuditLogsEntity } from '../audit/repositories/core-audit-logs.entity.js';
import { EventsLogEntity } from '../event-infrastructure/repositories/core-events-log.entity.js';
import { OutboxEventsEntity } from '../event-infrastructure/repositories/core-outbox-events.entity.js';
import { IdempotencyKeysEntity } from '../idempotency/repositories/core-idempotency-keys.entity.js';
import { CoreIdentityCreateGlobalUsers1796474027874 } from '../identity/migrations/master/1796474027874-CoreIdentity-CreateGlobalUsers.js';
import { CoreTenantRegistryCreateLibraryRegistry1796474027880 } from '../tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.js';
import { CoreAuthorizationCreateRolePermissionAssignments1796474027886 } from '../authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.js';
import { CoreIdentityCreateIdentitySecurityRecords1796474027892 } from '../identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.js';
import { CoreAuditCreateAuditRecords1796474027898 } from '../audit/migrations/master/1796474027898-CoreAudit-CreateAuditRecords.js';
import { CoreEventInfrastructureCreateEventsAndOutbox1796474027905 } from '../event-infrastructure/migrations/master/1796474027905-CoreEventInfrastructure-CreateEventsAndOutbox.js';
import { CoreIdempotencyCreateDurableIdempotency1796474027911 } from '../idempotency/migrations/master/1796474027911-CoreIdempotency-CreateDurableIdempotency.js';

export const MASTER_CORE_ENTITIES = [
  UsersEntity,
  LibrariesEntity,
  TenantDatabaseRegistriesEntity,
  TenantProvisioningAttemptsEntity,
  RolesEntity,
  PermissionsEntity,
  PermissionRoleAssignmentsEntity,
  RoleUserAssignmentsEntity,
  UserSessionsEntity,
  UserLoginAttemptsEntity,
  UserMfaEnrollmentsEntity,
  UserInvitationsEntity,
  AuditLogsEntity,
  EventsLogEntity,
  OutboxEventsEntity,
  IdempotencyKeysEntity,
];
export const MASTER_CORE_MIGRATIONS = [
  CoreIdentityCreateGlobalUsers1796474027874,
  CoreTenantRegistryCreateLibraryRegistry1796474027880,
  CoreAuthorizationCreateRolePermissionAssignments1796474027886,
  CoreIdentityCreateIdentitySecurityRecords1796474027892,
  CoreAuditCreateAuditRecords1796474027898,
  CoreEventInfrastructureCreateEventsAndOutbox1796474027905,
  CoreIdempotencyCreateDurableIdempotency1796474027911,
];
