// RESPONSIBILITY: Standalone seed helper for communication-whatsapp-templates (Rule 0G-B, Gate 8).
// FLOW: communication-whatsapp-templates.harness.ts -> communication-whatsapp-templates.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for communication-whatsapp-templates unit/harness tests.
 */
export function seedAdminCommunicationWhatsappTemplates(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
