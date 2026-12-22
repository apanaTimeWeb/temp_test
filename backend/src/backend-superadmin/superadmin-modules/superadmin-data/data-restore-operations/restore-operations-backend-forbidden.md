# Superadmin data-restore-operations Forbidden Operations & Guardrails

1. **No Sibling Module Coupling**: Never import sibling `@Module`, services, repositories, DTOs, or internal helpers from other submodules or domains.
2. **No New Sibling-Table Direct Writes**: Existing `markChecksumVerifiedAsync` update to `superadmin_backup_operations_records` is frozen legacy debt tracked in `BACKEND_RULE_CHECKLIST.md` (`P0-OWN`); never add new cross-table writes.
3. **No Candidate Table Activation**: Never drop or bypass the write/truncate block triggers on `superadmin_restore_executions` or `superadmin_restore_drills` without host approval.
4. **No Fake Success or Actor Fallback**: Never swallow PostgreSQL errors into empty lists/zeros and never fabricate `'superadmin'` actor IDs in audit logs.
5. **No Soft-Deleted Library Leakage**: Always filter `deleted_at IS NULL` when joining `public.libraries` or checking target library existence.
6. **No Unvalidated Query Formats**: Only `?format=json` and `?format=rag` are allowed; reject unsupported formats with `400 Bad Request`.
7. **No Unconfirmed Typed Restores**: When `targetType` is provided on restore requests, `confirmationText` must strictly equal `'CONFIRM-RESTORE'`.
8. **No Mismatched Tenant Targets**: Reject payloads where `targetLibraryId` and `targetTenantId` differ.
9. **No DDL in Request Path**: Never execute schema DDL inside controllers, services, or repositories.
10. **No Unauthorized Host/Package Edits**: Never edit `src/core/`, `superadmin-core/`, frontend files, or other submodules from within this unit scope.
