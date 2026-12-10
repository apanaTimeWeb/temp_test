// RESPONSIBILITY: Pure mapping for libraries-overview (response); no I/O, no framework state (Rule 89).
// FLOW: LibraryDirectoryQueryService -> superadmin-libraries-overview-response.mapper.ts -> mapped output

// Map authorized master directory rows to the documented six-field response.

import type { LibraryDirectoryRowDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-directory-response.dto.js';
import type { LibrarySummary } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-read.repository.js';

export function toLibraryDirectoryRow(row: LibrarySummary): LibraryDirectoryRowDto {
  const { id, revision, code, name, city, status } = row;
  return { id, revision, code, name, city, status };
}
