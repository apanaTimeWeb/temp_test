// RESPONSIBILITY: Shared domain record type for webhooks-endpoints.
// FLOW: SuperadminWebhooksEndpointsReadRepository | SuperadminWebhooksEndpointsService -> superadmin-webhooks-endpoints-record.types.ts

export interface WebhookEndpointRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
  readonly createdAt: string;
}
