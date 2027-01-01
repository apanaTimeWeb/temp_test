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
      documents: records.map((record, index) => ({
        id: `import-batch-${index}`,
        text: `Import batch #${index + 1} (${record.entityType}, ${record.rowCount} rows) is ${record.status}.`,
        metadata: {
          entityType: record.entityType,
          rowCount: record.rowCount,
          status: record.status,
        },
      })),
    };
  }
}
