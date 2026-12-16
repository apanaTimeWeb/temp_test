// RESPONSIBILITY: Shared domain record type for webhooks-endpoints.
// FLOW: SuperadminWebhooksEndpointsReadRepository | SuperadminWebhooksEndpointsService -> superadmin-webhooks-endpoints-record.types.ts

export interface WebhookEndpointRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly url: string;
  readonly description?: string;
  readonly secretMasked?: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
  readonly lastDeliveredAt?: string;
  readonly successRate?: string;
  readonly createdAt: string;
}
