// RESPONSIBILITY: Shared domain record type for integrations-providers.
// FLOW: SuperadminIntegrationsProvidersReadRepository | SuperadminIntegrationsProvidersService -> superadmin-integrations-providers-record.types.ts

export interface IntegrationProviderRecord {
  readonly providerKey: string;
  readonly enabled: boolean;
  readonly environment: 'SANDBOX' | 'PRODUCTION';
  readonly name?: string;
  readonly category?: string;
  readonly credentialsMasked?: Readonly<Record<string, string>>;
  readonly notes?: string;
  readonly updatedAt: string;
}
