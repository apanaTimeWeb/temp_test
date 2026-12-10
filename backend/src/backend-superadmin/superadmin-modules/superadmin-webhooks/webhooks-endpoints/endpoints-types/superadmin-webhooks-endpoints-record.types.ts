// RESPONSIBILITY: Shared domain record type for webhooks-endpoints.
export interface WebhookEndpointRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
  readonly createdAt: string;
}
