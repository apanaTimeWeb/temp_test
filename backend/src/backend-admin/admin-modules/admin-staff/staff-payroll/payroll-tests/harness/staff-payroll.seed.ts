// RESPONSIBILITY: Standalone seed helper for staff-payroll (Rule 0G-B, Gate 8).
// FLOW: staff-payroll.harness.ts -> staff-payroll.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for staff-payroll unit/harness tests.
 */
export function seedAdminStaffPayroll(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
