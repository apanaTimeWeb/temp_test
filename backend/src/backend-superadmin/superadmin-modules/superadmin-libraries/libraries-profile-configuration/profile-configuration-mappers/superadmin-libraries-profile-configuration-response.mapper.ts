// RESPONSIBILITY: Maps LibraryProfileConfigurationDomainRecord into canonical response & RAG markdown (Rule 28, Rule 117).
// FLOW: QueryService -> superadmin-libraries-profile-configuration-response.mapper.ts -> ApiSuccess envelope.

import type { LibraryProfileConfigurationDomainRecord } from '../profile-configuration-types/superadmin-libraries-profile-configuration-types.ts';
import type { SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto } from '../profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-response.dto.ts';

export function mapLibraryProfileToResponseDto(
  record: LibraryProfileConfigurationDomainRecord,
  requestId: string,
  statusCode: number = 200,
): SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto {
  return Object.freeze({
    success: true as const,
    message: 'OK',
    data: record,
    requestId,
    statusCode,
  });
}

export function mapLibraryProfileToRagMarkdown(record: LibraryProfileConfigurationDomainRecord | null): string {
  if (!record) return '# Library Profile Configuration\n\nNo profile configuration found.';
  return `# Library Profile Configuration\n- Name: ${record.fullName}\n- Email: ${record.email}\n- Revision: ${record.revision}`;
}
