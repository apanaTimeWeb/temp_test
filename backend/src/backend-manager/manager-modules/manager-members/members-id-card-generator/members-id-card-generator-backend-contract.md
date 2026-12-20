# Manager members-id-card-generator Frozen API & Event Contract

Base path: `/api/v1/manager/members/id-cards` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (5/5)

### 1. `GET /api/v1/manager/members/id-cards`
- **Handler**: `ManagerMembersIdCardGeneratorQueryController.listIdCards` -> `ManagerMembersIdCardGeneratorService.listIdCards()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerIdCardListQueryDto` (`branchId?`, `memberId?`, `page?`, `limit?` max 100, `format?` in `json|rag`)
- **Behavior**: Branch-scoped (`403` cross-branch, `404` missing branch), branch-scoped joins (`m`, `sh`, `s`), `ORDER BY c.issued_date DESC, c.created_at DESC, c.id DESC`, `buildPaginationMeta` (`totalPages = 0` empty), `?format=rag` preserves canonical envelope and strips PII (`memberName`, `phone`, `smartId`, `qrPayload`, `wifiSsid`, `wifiPassword`, `helpdeskPhone`, `emergencyPhone`, `libraryId`, secrets).

### 2. `GET /api/v1/manager/members/id-cards/candidates`
- **Handler**: `ManagerMembersIdCardGeneratorQueryController.listCandidates` -> `ManagerMembersIdCardGeneratorService.listCandidates()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Branch-scoped (`403`/`404`), returns up to 300 members with branch-scoped joins (`sh`, `s`, `lk`, `bs`, `sub`, `idc`), `dueMinor` parsed safely from `::bigint::text`, `ORDER BY m.name ASC, m.id ASC`.

### 3. `GET /api/v1/manager/members/id-cards/:id`
- **Handler**: `ManagerMembersIdCardGeneratorQueryController.getCandidateById` -> `ManagerMembersIdCardGeneratorService.getCandidateById()`
- **Auth**: `Authorization: Bearer <jwt>`, `rateLimitTier = MANAGER_MEMBERS_READ`
- **Params**: `id` (`ParseUUIDPipe()` non-v4-locked)
- **Behavior**: Returns single member ID card candidate profile; `404` if missing, `403` on cross-branch.

### 4. `POST /api/v1/manager/members/id-cards`
- **Handler**: `ManagerMembersIdCardGeneratorCommandController.generateCard` -> `ManagerMembersIdCardGeneratorService.generateCard()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `GenerateManagerIdCardDto` (`memberId` UUID, `templateCode?` <=40 chars matching live PG `varchar(40)`)
- **Behavior**: Status `201`, cross-branch `403`, bounded `cardNumber` `<= 40` chars (`CARD-<code>-<hex6>`), `qrPayload` `<= 255` chars, tenant `businessDate` (`libraries.timezone`), explicit `::public.manager_member_id_cards_status_enum` cast, atomic redacted `audit_logs` (`ID_CARD_GENERATED`).

### 5. `PATCH /api/v1/manager/members/id-cards/:id/print`
- **Handler**: `ManagerMembersIdCardGeneratorCommandController.recordPrint` -> `ManagerMembersIdCardGeneratorService.recordPrint()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Params**: `id` (`ParseUUIDPipe()`)
- **Behavior**: Status `200`, locks card `FOR UPDATE`, cross-branch `403`, increments `print_count = print_count + 1` (no fake `revision` column update), records atomic redacted `audit_logs` (`ID_CARD_PRINTED`).

## Emitted Domain Events
- **None registered**: `manager.members.id_card.generated` / `printed` are NOT registered in `src/core/event-registry.constants.ts`; no unregistered events are emitted. Mutations record `public.audit_logs` atomically.

## Consumed Events
None declared.
