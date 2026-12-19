import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_COMMUNICATION_NOTICES_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/config/superadmin_communication_notices.url_config';
import { SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/api/superadmin_communication_notices.query_keys';
import { extractCommunicationNoticesArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesEnvelope';

const LEAF_DIR = resolve(__dirname, '..');

describe('communication_notices audit regressions', () => {
  it('encodes dynamic notice IDs and scopes query keys locally', () => {
    expect(SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_DETAIL('n/1?x=2')).toContain('n%2F1%3Fx%3D2');
    expect(SUPERADMIN_COMMUNICATION_NOTICES_API.NOTICE_BROADCAST('n/2')).toContain('n%2F2');
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS.scopedLists(scope)).toContain('t1');
    expect(extractCommunicationNoticesArray({ data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
  });

  it('enforces leaf isolation, z-30 overlays, and semantic text tokens', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notices_read.api.ts'), 'utf8');
    const modalsSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesModals.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    const pageSource = readFileSync(resolve(LEAF_DIR, 'page.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(apiSource).not.toContain('extractSuperadminArray');
    expect(modalsSource).not.toContain('z-50');
    expect(modalsSource).toContain('aria-modal="true"');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(pageSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });
});
