// Map authorized master directory rows to the documented six-field response.
import type { LibraryDirectoryRowDto } from '../overview-dto/superadmin-libraries-overview-library-directory-response.dto.ts';
import type { LibrarySummary } from '../overview-repositories/superadmin-libraries-overview-read.repository.ts';

export function toLibraryDirectoryRow(row: LibrarySummary): LibraryDirectoryRowDto {
  const { id, revision, code, name, city, status } = row;
  return { id, revision, code, name, city, status };
}
