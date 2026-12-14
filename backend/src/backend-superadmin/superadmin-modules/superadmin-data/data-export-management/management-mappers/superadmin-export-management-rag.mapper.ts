// RESPONSIBILITY: RAG projection mapper for superadmin-export-management.
// FLOW: SuperadminExportManagementQueryController -> SuperadminExportManagementRagMapper -> RAG document

export interface ExportManagementRagDocument {
  readonly format: 'rag';
  readonly module: 'export-management';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly dataset: string;
      readonly format: string;
      readonly status: string;
      readonly libraryId: string | null;
    };
  }[];
}

export class SuperadminExportManagementRagMapper {
  static toRagDocument(
    records: ReadonlyArray<{
      readonly id: string;
      readonly dataset: string;
      readonly format: string;
      readonly status: string;
      readonly libraryId?: string | null;
      readonly createdAt?: string;
    }>,
  ): ExportManagementRagDocument {
    return {
      format: 'rag',
      module: 'export-management',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record) => ({
        id: record.id,
        text: `Export job ${record.id} for dataset ${record.dataset} (${record.format}) is currently ${record.status}.`,
        metadata: {
          dataset: record.dataset,
          format: record.format,
          status: record.status,
          libraryId: record.libraryId ?? null,
        },
      })),
    };
  }
}
