// schemas/superadmin_integrations_overview.schema.ts
// Zod schemas for form validation and API boundary response parsing in integrations_overview.
import { z } from 'zod';

export const GatewayUpdateFormSchema = z.object({
  environment: z.enum(['Production', 'Sandbox']),
  credentials: z.record(z.string(), z.string()),
  isEnabled: z.boolean(),
  notes: z.string().max(500).optional(),
});

export const WebhookCreateFormSchema = z.object({
  url: z.string().trim().url('Valid HTTPS URL is required').refine((u) => u.startsWith('https://'), 'Webhook URL must use HTTPS'),
  description: z.string().trim().min(1, 'Description is required').max(512),
  events: z.array(z.string().min(1)).min(1, 'Select at least one webhook event'),
  isActive: z.boolean(),
});

export const ApiKeyCreateFormSchema = z.object({
  name: z.string().trim().min(3, 'Key name must be at least 3 characters').max(80),
  roleScope: z.string().trim().min(1),
  ipAllowlist: z.array(z.string().trim().min(1)).max(128),
  rateLimitRpm: z.coerce.number().int().min(10).max(50000),
});

export const RateLimitPolicyFormSchema = z.object({
  requestsPerMinute: z.coerce.number().int().min(10).max(100000),
  dailyQuota: z.coerce.number().int().min(0).max(100000000),
  burstLimit: z.coerce.number().int().min(10).max(200000),
  enforceIpAllowlist: z.boolean(),
  globalIpAllowlist: z.array(z.string().trim().min(1)).max(128),
});

export const IntegrationSummarySchema = z.object({
  totalGateways: z.coerce.number().int().min(0),
  activeGateways: z.coerce.number().int().min(0),
  testModeGateways: z.coerce.number().int().min(0),
  failedWebhooksCount: z.coerce.number().int().min(0),
  activeApiKeysCount: z.coerce.number().int().min(0),
  todayApiRequestsCount: z.coerce.number().int().min(0),
});

export const IntegrationGatewayResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(['payment', 'messaging', 'email', 'storage', 'hardware', 'biometric', 'all']),
  providerKey: z.string().min(1),
  status: z.enum(['connected', 'disconnected', 'test_mode', 'degraded']),
  environment: z.enum(['Production', 'Sandbox', 'production', 'sandbox']),
  lastPing: z.string(),
  isEnabled: z.boolean(),
  credentialsMasked: z.record(z.string(), z.string()),
  notes: z.string().optional(),
});

export const WebhookEndpointResponseSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  description: z.string(),
  events: z.array(z.string()),
  secretMasked: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
  lastDeliveredAt: z.string(),
  successRate: z.string(),
});

export const WebhookRetryResponseSchema = z.object({
  id: z.string().min(1),
  webhookId: z.string(),
  eventName: z.string(),
  targetUrl: z.string(),
  statusCode: z.coerce.number().int(),
  errorMessage: z.string(),
  attemptsCount: z.coerce.number().int().min(0),
  maxAttempts: z.coerce.number().int().min(1),
  lastAttemptAt: z.string(),
  payloadSnippet: z.string(),
});

export const ApiKeyResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  prefix: z.string(),
  maskedKey: z.string(),
  roleScope: z.string(),
  status: z.enum(['active', 'revoked', 'expired', 'expiring_soon']),
  createdAt: z.string(),
  lastUsedAt: z.string(),
  ipAllowlist: z.array(z.string()),
  rateLimitRpm: z.coerce.number().int().min(0),
});

export const RateLimitPolicyResponseSchema = z.object({
  requestsPerMinute: z.coerce.number().int().min(0),
  dailyQuota: z.coerce.number().int().min(0),
  burstLimit: z.coerce.number().int().min(0),
  enforceIpAllowlist: z.boolean(),
  globalIpAllowlist: z.array(z.string()),
});

export const IntegrationLogResponseSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string(),
  provider: z.string(),
  category: z.string(),
  direction: z.enum(['inbound', 'outbound']),
  method: z.enum(['GET', 'POST', 'PATCH', 'DELETE']),
  endpoint: z.string(),
  statusCode: z.coerce.number().int(),
  latencyMs: z.coerce.number(),
  requestId: z.string(),
  requestPayload: z.string(),
  responsePayload: z.string(),
});

export const PlanEntitlementResponseSchema = z.object({
  planId: z.string().min(1),
  planName: z.string().min(1),
  tier: z.enum(['Free', 'Starter', 'Growth', 'Enterprise']),
  allowedProviders: z.record(z.string(), z.boolean()),
});

export const IntegrationsLibraryOptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().default(''),
});

export const ApiGuardSimulationResultSchema = z.object({
  status: z.coerce.number().int(),
  allowed: z.boolean(),
  latencyMs: z.coerce.number(),
  curlCommand: z.string(),
  requestHeaders: z.record(z.string(), z.string()),
  responsePayload: z.record(z.string(), z.unknown()),
});
