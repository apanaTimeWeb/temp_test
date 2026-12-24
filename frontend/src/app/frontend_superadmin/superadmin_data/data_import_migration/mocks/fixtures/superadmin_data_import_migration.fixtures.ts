// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/mocks/fixtures/superadmin_data_import_migration.fixtures.ts
/**
 * @file superadmin_data_import_migration.fixtures.ts
 * @description Standard fixtures for Reading Room Data Import, Pre-flight Validation, and Migration History.
 */

import type {
  ImportBatchRecord,
  PreflightValidationResult,
  ImportOverview,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';

export const MOCK_IMPORT_OVERVIEW: ImportOverview = {
  totalBatchesRun: 3,
  totalRecordsIngested: 120,
  lastMigrationAt: '2026-11-20T16:30:00.000Z',
  activeRollbackSnapshotsCount: 2,
};

export const MOCK_PREFLIGHT_RESULT: PreflightValidationResult = {
  preflightId: 'pfl-2026-991',
  fileName: 'delhi_central_members.csv',
  fileSizeBytes: 24519,
  entityType: 'MEMBERS',
  totalRows: 50,
  validRows: 47,
  invalidRows: 2,
  duplicateRows: 1,
  issues: [
    { rowNumber: 14, field: 'phone', message: 'Valid phone number (min 7 digits) is required', severity: 'ERROR' },
    { rowNumber: 29, field: 'email', message: '"student@example.com" already exists in target database', severity: 'DUPLICATE', duplicateIdentifier: 'student@example.com' },
    { rowNumber: 42, field: 'join_date', message: 'join_date must be YYYY-MM-DD', severity: 'ERROR' },
  ],
  canProceed: false,
};

export const MOCK_IMPORT_BATCHES: ImportBatchRecord[] = [
  {
    id: 'batch-001',
    batchNumber: 'MIG-2026-11-20-001',
    tenantId: 'tnt-delhi-central',
    tenantName: 'Delhi Central Library',
    branchId: 'br-delhi-main',
    branchName: 'Main Branch',
    entityType: 'SEATS',
    originalFileName: 'delhi_seats.csv',
    totalRecords: 60,
    importedRecords: 58,
    failedRecords: 0,
    duplicateRecords: 2,
    status: 'COMPLETED',
    rollbackSnapshotId: 'snp-rollback-001',
    errorCsvUrl: '/api/v1/superadmin/data/imports/batches/batch-001/errors.csv',
    createdAt: '2026-11-20T14:00:00.000Z',
    completedAt: '2026-11-20T14:00:05.000Z',
    operatorId: 'superadmin@institution.edu',
  },
  {
    id: 'batch-002',
    batchNumber: 'MIG-2026-11-19-002',
    tenantId: 'tnt-mumbai-suburb',
    tenantName: 'Mumbai Metro Library Network',
    branchId: 'br-mumbai-west',
    branchName: 'West Campus',
    entityType: 'MEMBERS',
    originalFileName: 'mumbai_members.json',
    totalRecords: 62,
    importedRecords: 62,
    failedRecords: 0,
    duplicateRecords: 0,
    status: 'COMPLETED',
    rollbackSnapshotId: 'snp-rollback-002',
    errorCsvUrl: null,
    createdAt: '2026-11-19T09:30:00.000Z',
    completedAt: '2026-11-19T09:30:04.000Z',
    operatorId: 'migration.lead@institution.edu',
  },
  {
    id: 'batch-003',
    batchNumber: 'MIG-2026-11-18-003',
    tenantId: 'tnt-bangalore-tech',
    tenantName: 'Bengaluru Digital Learning Vault',
    branchId: 'br-blr-hq',
    branchName: 'HQ Branch',
    entityType: 'PAYMENTS',
    originalFileName: 'november_payments.csv',
    totalRecords: 40,
    importedRecords: 40,
    failedRecords: 0,
    duplicateRecords: 0,
    status: 'ROLLED_BACK',
    rollbackSnapshotId: 'snp-rollback-003',
    errorCsvUrl: null,
    createdAt: '2026-11-18T16:00:00.000Z',
    completedAt: '2026-11-18T16:00:03.000Z',
    operatorId: 'superadmin@institution.edu',
  },
];
