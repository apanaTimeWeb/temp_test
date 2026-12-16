// RESPONSIBILITY: Shared domain record type for api-access-keys.
// FLOW: SuperadminApiAccessKeysReadRepository | SuperadminApiAccessKeysService -> superadmin-api-access-keys-record.types.ts

export interface ApiAccessKeyMetadataRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly label: string;
  readonly keyPrefix: string;
  readonly keyHash?: string;
  readonly scopes: readonly string[];
  readonly ipAllowlist?: readonly string[];
  readonly rateLimitRpm?: number;
  readonly lastUsedAt?: string;
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}
