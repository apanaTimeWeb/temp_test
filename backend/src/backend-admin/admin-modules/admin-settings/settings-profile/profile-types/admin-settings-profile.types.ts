// RESPONSIBILITY: Isolated types for admin settings profile.
// FLOW: Repositories / Services -> admin-settings-profile.types.ts
export interface UpsertProfileSettingInput {
  readonly gymId: string;
  readonly libraryName: string;
  readonly ownerName: string;
  readonly email: string;
  readonly phone: string;
  readonly address?: string | null;
  readonly bio?: string | null;
}
