# Manager settings-help-support Frozen API & Event Contract

Base path: `/api/v1/manager/settings/help-support` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

All ticket and announcement routes derive `libraryId`, `actorId`, `actorBranchId`, and `actorRole` from verified JWT context and reject cross-branch access with `403 FORBIDDEN`.

## Public HTTP Endpoints (5/5)

### 1. `GET /api/v1/manager/settings/help-support/tickets`
- **Handler**: `ManagerSettingsHelpSupportQueryController.listTickets` → `ManagerSettingsHelpSupportService.listTickets()`
- **Query DTO**: `ManagerHelpSupportQueryDto` (`branchId?`, `status?: OPEN|IN_PROGRESS|RESOLVED|CLOSED|ALL`, `page`, `limit`, `format?: json|rag`)
- **Response**: `200 OK`, paginated `ApiSuccess<ManagerSupportTicketDomain[]>` (`buildPaginationMeta`, `totalPages=0` empty) or PII-free envelope RAG projection.

### 2. `GET /api/v1/manager/settings/help-support/tickets/:id`
- **Handler**: `ManagerSettingsHelpSupportQueryController.getTicketById` → `ManagerSettingsHelpSupportService.getTicketById()`
- **Param**: `id` (`ParseUUIDPipe`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSupportTicketDomain>` (`403` if ticket belongs to another branch, `404` if missing).

### 3. `POST /api/v1/manager/settings/help-support/tickets`
- **Handler**: `ManagerSettingsHelpSupportCommandController.createTicket` → `ManagerSettingsHelpSupportService.createTicket()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `CreateManagerSupportTicketDto` (`branchId?`, `category<=64`, `subject<=180`, `description<=2000`, `priority?: LOW|MEDIUM|HIGH|URGENT`)
- **Response**: `201 Created`, `ApiSuccess<ManagerSupportTicketDomain>`. Writes atomic redacted `public.audit_logs` and emits registered `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`.

### 4. `GET /api/v1/manager/settings/help-support/announcements`
- **Handler**: `ManagerSettingsHelpSupportQueryController.listAnnouncements` → `ManagerSettingsHelpSupportService.listAnnouncements()`
- **Query DTO**: `ManagerHelpSupportQueryDto` (`branchId?`, `page`, `limit`, `format?: json|rag`)
- **Response**: `200 OK`, paginated `ApiSuccess<ManagerSupportAnnouncementDomain[]>` filtered by tenant `libraries.timezone` business date (`valid_till >= $2::date`).

### 5. `GET /api/v1/manager/settings/help-support/system-status`
- **Handler**: `ManagerSettingsHelpSupportQueryController.getSystemStatus` → `ManagerSettingsHelpSupportService.getSystemStatus()`
- **Response**: `200 OK`, `ApiSuccess<ManagerSystemStatusDomain>` using live `SELECT 1 AS ok` DB ping.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`

## Consumed Events
None declared.
