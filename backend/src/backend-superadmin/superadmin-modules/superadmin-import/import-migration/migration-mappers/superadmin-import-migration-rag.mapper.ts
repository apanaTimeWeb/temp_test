// RESPONSIBILITY: RAG projection mapper for superadmin-import-migration.
// FLOW: SuperadminImportMigrationQueryController -> SuperadminImportMigrationRagMapper -> RAG document

export interface ImportMigrationRagDocument {
  readonly format: 'rag';
  readonly module: 'import-migration';
  readonly generatedAt: string;
  readonly totalRecords: number;
  readonly documents: readonly {
    readonly id: string;
    readonly text: string;
    readonly metadata: {
      readonly libraryId: string;
      readonly entityType: string;
      readonly rowCount: number;
      readonly status: string;
    };
  }[];
}

export class SuperadminImportMigrationRagMapper {
  static toRagDocument(
    records: ReadonlyArray<{
      readonly id: string;
      readonly libraryId: string;
      readonly entityType: string;
      readonly rowCount: number;
      readonly status: string;
    }>,
  ): ImportMigrationRagDocument {
    return {
      format: 'rag',
      module: 'import-migration',
      generatedAt: new Date().toISOString(),
      totalRecords: records.length,
      documents: records.map((record) => ({
        id: record.id,
        text: `Import batch ${record.id} for library ${record.libraryId} (${record.entityType}, ${record.rowCount} rows) is ${record.status}.`,
        metadata: {
          libraryId: record.libraryId,
          entityType: record.entityType,
          rowCount: record.rowCount,
          status: record.status,
        },
      })),
    };
  }
}
