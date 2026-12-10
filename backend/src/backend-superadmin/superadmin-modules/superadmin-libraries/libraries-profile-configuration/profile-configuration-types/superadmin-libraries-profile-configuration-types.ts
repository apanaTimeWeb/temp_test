// RESPONSIBILITY: Pure TypeScript contracts for libraries-profile-configuration (Rule 4).
// FLOW: SuperadminLibrariesProfileConfigurationCommandResponseDto | SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService | +1 more -> superadmin-libraries-profile-configuration-types.ts

export interface LibraryProfileConfigurationDomainRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly revision: number;
}
