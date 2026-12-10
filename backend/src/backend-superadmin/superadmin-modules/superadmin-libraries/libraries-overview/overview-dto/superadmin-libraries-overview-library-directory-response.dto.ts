// RESPONSIBILITY: Request/response contract for libraries-overview (library directory response); validated at the HTTP/service boundary and local to this sub-module (WET).
// FLOW: LibraryDirectoryQueryService | superadmin-libraries-overview-response.mapper.ts -> superadmin-libraries-overview-library-directory-response.dto.ts

// Public projection of a platform library. Contact and tenant routing data are private.
export interface LibraryDirectoryRowDto {
  readonly id: string;
  readonly revision: number;
  readonly code: string;
  readonly name: string;
  readonly city: string;
  readonly status: string;
}
