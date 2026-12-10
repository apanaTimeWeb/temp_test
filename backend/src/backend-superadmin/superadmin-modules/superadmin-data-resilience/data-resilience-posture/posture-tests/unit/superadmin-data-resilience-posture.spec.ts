import test from 'node:test';
import assert from 'node:assert/strict';

import { dataResiliencePostureScenarios } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-tests/fixtures/superadmin-data-resilience-posture-mock-scenarios.js';

test('data-resilience-posture scenarios cover 8 states', () => { assert.equal(Object.keys(dataResiliencePostureScenarios).length, 8); });
