// RESPONSIBILITY: Formats features-tenant-overrides domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminFeaturesTenantOverridesRagMapper -> mapped output

const ALLOWED_OVERRIDE_KEYS = new Set([
  'featureKey',
  'moduleKey',
  'overrideState',
  'state',
  'status',
  'enabled',
  'forceEnabled',
  'killSwitch',
  'expiresAt',
  'planTier',
  'scope',
]);

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

export class SuperadminFeaturesTenantOverridesRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => {
      const safe: Record<string, unknown> = { ref: `override-${i + 1}` };
      for (const key of Object.keys(r)) {
        if (!ALLOWED_OVERRIDE_KEYS.has(key)) continue;
        const val = r[key];
        safe[key] = typeof val === 'string' ? val.replace(UUID_RE, '[redacted-id]').replace(EMAIL_RE, '[redacted-email]') : val;
      }
      return `${i + 1}. ${JSON.stringify(safe)}`;
    });
    return { format: 'rag', module: 'superadmin-features-tenant-overrides', total: records.length, document: lines.join('\n') };
  }
}
