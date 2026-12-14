// RESPONSIBILITY: Projects API access key list into compact markdown for ?format=rag consumers.
// FLOW: SuperadminApiAccessKeysQueryController -> SuperadminApiAccessKeysRagMapper.toRagDocument

import type { SuperadminApiAccessKeysApiKeyListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-api-key-list-response.dto.js';

/**
 * Formats superadmin API access key metadata as compact markdown for RAG/LLM consumption.
 */
export class SuperadminApiAccessKeysRagMapper {
  /**
   * Converts an API access key list response into a concise markdown document.
   */
  static toRagDocument(result: SuperadminApiAccessKeysApiKeyListResponseDto): string {
    const lines = result.items.map(
      (item) =>
        `- **${item.label}** (\`${item.keyPrefix}\`) | Library: \`${item.libraryId}\` | Status: \`${item.status}\` | Scopes: ${item.scopes.join(', ')}`,
    );
    return ['# Superadmin API Access Keys', `- **Total Keys**: ${result.total}`, ...lines].join('\n');
  }
}
