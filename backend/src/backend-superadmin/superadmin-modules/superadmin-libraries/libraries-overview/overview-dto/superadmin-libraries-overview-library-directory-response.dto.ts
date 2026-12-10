// RESPONSIBILITY: Superadmin module artifact for superadmin-libraries-overview-library-directory-response.dto.ts.
// Public projection of a platform library. Contact and tenant routing data are private.
export interface LibraryDirectoryRowDto {
  readonly id: string;
  readonly revision: number;
  readonly code: string;
  readonly name: string;
  readonly city: string;
  readonly status: string;
}
