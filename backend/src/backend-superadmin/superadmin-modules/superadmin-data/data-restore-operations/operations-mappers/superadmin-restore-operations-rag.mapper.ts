// RESPONSIBILITY: RAG markdown projection mapper for data-restore-operations.
// FLOW: SuperadminRestoreOperationsQueryController -> SuperadminRestoreOperationsRagMapper -> RAG document

import type { RestoreJobRecord } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-types/superadmin-restore-operations.types.js';

export interface RestoreOperationsRagDocument {
  readonly format: 'rag';
  readonly module: 'data-restore-operations';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly snapshotId: string;
      readonly operationType: string;
      readonly status: string;
      readonly checksumVerified: boolean;
    };
  }[];
}

export class SuperadminRestoreOperationsRagMapper {
  static toRagDocument(records: ReadonlyArray<RestoreJobRecord>): RestoreOperationsRagDocument {
    return {
      format: 'rag',
      module: 'data-restore-operations',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record) => ({
        id: record.id,
        text: `Restore job ${record.id} (${record.operationType}) for snapshot ${record.snapshotId} is ${record.status}.`,
        metadata: {
          snapshotId: record.snapshotId,
          operationType: record.operationType,
          status: record.status,
          checksumVerified: record.checksumVerified,
        },
      })),
    };
  }
}
