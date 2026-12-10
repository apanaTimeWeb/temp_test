// RESPONSIBILITY: Standalone seed helper for data-resilience-posture (Rule 0G-B, Gate 8).
// FLOW: data-resilience-posture.harness.ts -> data-resilience-posture.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for data-resilience-posture unit/harness tests.
 */
export function seedDataResiliencePosture(): ReadonlyArray<{ id: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000201', status: 'HEALTHY' }];
}
