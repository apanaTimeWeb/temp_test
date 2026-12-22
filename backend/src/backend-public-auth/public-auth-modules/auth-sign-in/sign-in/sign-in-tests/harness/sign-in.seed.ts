// RESPONSIBILITY: Standalone seed helper for sign-in (Rule 0G-B, Gate 8).
// FLOW: sign-in.harness.ts -> sign-in.seed.ts -> deterministic offline seed rows

/** Deterministic idempotent seed entries for sign-in unit/harness tests (zero real credentials). */
export function seedPublicAuthSignIn(): ReadonlyArray<{ id: string; email: string; status: string; role: string }> {
  return [
    {
      id: '00000000-0000-4000-8000-000000000501',
      email: 'demo@libraryos.example',
      status: 'ACTIVE',
      role: 'superadmin',
    },
  ];
}
