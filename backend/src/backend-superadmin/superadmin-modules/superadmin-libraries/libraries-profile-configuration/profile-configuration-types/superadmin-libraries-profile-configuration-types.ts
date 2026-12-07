// RESPONSIBILITY: Pure TypeScript contracts for libraries-profile-configuration (Rule 4).
// FLOW: Domain/DTO/Mappers -> superadmin-libraries-profile-configuration-types.ts -> ORM-free data contracts.

export interface LibraryProfileConfigurationDomainRecord {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly revision: number;
}
