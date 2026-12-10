// RESPONSIBILITY: Shared domain record type for integrations-providers.
export interface IntegrationProviderRecord {
  readonly providerKey: string;
  readonly enabled: boolean;
  readonly environment: 'SANDBOX' | 'PRODUCTION';
  readonly updatedAt: string;
}
