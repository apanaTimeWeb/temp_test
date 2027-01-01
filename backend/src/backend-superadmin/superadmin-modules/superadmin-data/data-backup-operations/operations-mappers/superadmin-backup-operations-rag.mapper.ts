// RESPONSIBILITY: Projects backup operation records into compact markdown for ?format=rag consumers.
// FLOW: SuperadminBackupOperationsQueryController -> SuperadminBackupOperationsRagMapper.toRagDocument

import type { SuperadminBackupOperationsBackupSchedulesResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-command-response.dto.js';

/**
 * Formats superadmin backup operations as compact markdown for RAG/LLM consumption.
 */
export class SuperadminBackupOperationsRagMapper {
  /**
   * Converts a backup operations list response into concise markdown.
   */
  static toRagDocument(result: SuperadminBackupOperationsBackupSchedulesResponseDto): string {
    const lines = result.items.map(
      (item, i) => `- \`backup-${i + 1}\` | Scope: \`${item.scope}\` | Status: \`${item.status}\` | Created: ${item.createdAt}`,
    );
    return ['# Superadmin Backup Operations', `- **Total Records**: ${result.total}`, ...lines].join('\n');
  }
}
