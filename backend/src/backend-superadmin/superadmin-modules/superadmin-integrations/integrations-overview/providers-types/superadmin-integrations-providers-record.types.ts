// RESPONSIBILITY: Shared domain record type for integrations-providers.
// FLOW: SuperadminIntegrationsProvidersReadRepository | SuperadminIntegrationsProvidersService -> superadmin-integrations-providers-record.types.ts

export interface IntegrationProviderRecord {
  readonly providerKey: string;
  readonly enabled: boolean;
  readonly environment: 'SANDBOX' | 'PRODUCTION';
  readonly updatedAt: string;
}
