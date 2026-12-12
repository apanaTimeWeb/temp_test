// RESPONSIBILITY: Define source-level test coverage for subscriptions active subscribers using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_subscriptions/subscriptions_active_subscribers/tests/SuperadminSubscriptionsActiveSubscribersMockScenarioCatalog.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_CANONICAL_SCENARIOS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/mocks/scenarios/SuperadminSubscriptionsActiveSubscribersMockScenarios';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
describe('subscriptions_active_subscribers canonical mock scenario catalog', () => {
  it('declares the required eight scenario states without inventing backend contracts', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_CANONICAL_SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'ACTIVE', 'EMPTY', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'LOADING', 'MUTATION_FAILURE', 'UNAVAILABLE_MUTATION',
    ]);
    expect(Object.fromEntries(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_CANONICAL_SCENARIOS.map((scenario) => [scenario.id, scenario.executableWithoutBackendContract]))).toEqual({
      "ACTIVE": true,
      "EMPTY": true,
      "SERVER_500": false,
      "TIMEOUT": false,
      "UNAUTHORIZED": false,
      "LOADING": true,
      "MUTATION_FAILURE": false,
      "UNAVAILABLE_MUTATION": true
    });
  });
});

// RBG source-coverage assertions: generated from the selected leaf source during the frozen batch.

describe('RBG source-coverage assertions', () => {
  it('keeps declared rendered field identifiers present in the owning PageClient source', () => {
    const pageSource = readFileSync(resolve(__dirname, '../components/SuperadminSubscriptionsActiveSubscribersPageClient.tsx'), 'utf8');
    const renderedFields = ["Active Subscribers", "branches", "members", "mrr", "name", "plan", "price", "status", "storage", "tenant"];
    expect(renderedFields.length).toBeGreaterThan(0);
    for (const field of renderedFields) expect(pageSource).toContain(field);
  });
});
