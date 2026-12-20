// RESPONSIBILITY: Maps LibraryProfileConfigurationDomainRecord into canonical response & RAG markdown (Rule 28, Rule 117).
// FLOW: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> superadmin-libraries-profile-configuration-response.mapper.ts -> mapped output

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';
import type { SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-response.dto.js';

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
  const domainPart = record.email.includes('@') ? record.email.split('@')[1] : 'redacted';
  return `# Library Profile Configuration\n- Name: ${record.fullName}\n- Email: ***@${domainPart}\n- Revision: ${record.revision}`;
}
