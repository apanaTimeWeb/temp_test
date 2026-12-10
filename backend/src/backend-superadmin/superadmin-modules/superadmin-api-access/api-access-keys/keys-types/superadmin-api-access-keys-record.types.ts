// RESPONSIBILITY: Shared domain record type for api-access-keys.
export interface ApiAccessKeyMetadataRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly label: string;
  readonly keyPrefix: string;
  readonly scopes: readonly string[];
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}
