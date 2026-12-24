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

  it('enforces export/print escaping, confirm z-30, aria-sort, not-found a11y, and EN/HI parity', async () => {
    const confirmSrc = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminCommunicationNoticesConfirm.ts'), 'utf8');
    const tableSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesSemanticTable.tsx'), 'utf8');
    const printSrc = readFileSync(resolve(LEAF_DIR, 'utils/SuperadminCommunicationNoticesPrintUtils.ts'), 'utf8');
    const notFoundSrc = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');

    expect(confirmSrc).toContain('fixed inset-0 z-30');
    expect(tableSrc).toContain('aria-sort=');
    expect(printSrc).toContain("replaceAll(\"'\", '&#39;')");
    expect(printSrc).toContain('locale = ');
    expect(notFoundSrc).toContain("getTranslations('SUPERADMIN_COMMUNICATION')");
    expect(notFoundSrc).toContain('min-h-11');

    const { escapeExcelCell } = await import(
      '@/app/frontend_superadmin/superadmin_communication/communication_notices/utils/SuperadminCommunicationNoticesExportUtils'
    );
    expect(escapeExcelCell('=1+1')).toBe('&#39;=1+1');
    expect(escapeExcelCell('+cmd')).toBe('&#39;+cmd');
    expect(escapeExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
    expect(escapeExcelCell('\t=1')).toBe('&#39;\t=1');
    expect(escapeExcelCell(`<img src='x' onerror="alert(1)">&`)).toBe(
      '&lt;img src=&#39;x&#39; onerror=&quot;alert(1)&quot;&gt;&amp;',
    );

    const en = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_communication_notices_en.json'), 'utf8'));
    const hi = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_communication_notices_hi.json'), 'utf8'));
    expect(Object.keys(en.SUPERADMIN_COMMUNICATION.COPY).sort()).toEqual(
      Object.keys(hi.SUPERADMIN_COMMUNICATION.COPY).sort(),
    );
    expect(Object.keys(en.SUPERADMIN_COMMUNICATION.VALIDATION).sort()).toEqual(
      Object.keys(hi.SUPERADMIN_COMMUNICATION.VALIDATION).sort(),
    );
  });

  it('enforces priority/category, IST date parity, postedByName display, honest broadcast copy, and Rule 75 ceilings', () => {
    const apiSrc = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notices_read.api.ts'), 'utf8');
    const modalsSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesModals.tsx'), 'utf8');
    const confirmModalsSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesConfirmModals.tsx'), 'utf8');
    const pageClientSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesPageClient.tsx'), 'utf8');
    const colsSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesTableColumns.tsx'), 'utf8');
    const audienceSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesAudienceFields.tsx'), 'utf8');
    const enRaw = readFileSync(resolve(LEAF_DIR, 'locales/superadmin_communication_notices_en.json'), 'utf8');

    expect(apiSrc).toContain('Asia/Kolkata');
    expect(apiSrc).not.toContain('const todayUtc =');
    expect(modalsSrc).toContain('notice-priority');
    expect(modalsSrc).toContain('notice-category');
    expect(confirmModalsSrc).toContain('NOTICES_BROADCAST_IN_APP_INFO');
    expect(confirmModalsSrc).toContain('NOTICES_BROADCAST_MANUAL_ONLY_WARN');
    expect(audienceSrc).toContain('NOTICES_WHATSAPP_ONLY_WARNING');
    expect(colsSrc).toContain("field: 'postedByName'");
    expect(colsSrc).not.toContain("field: 'postedBy'");
    expect(enRaw).not.toMatch(/triggers third-party paid gateway/i);

    for (const src of [modalsSrc, confirmModalsSrc, pageClientSrc, colsSrc, audienceSrc]) {
      expect(src.split(/\r?\n/).length).toBeLessThanOrEqual(300);
    }
    expect(pageClientSrc).not.toContain('h-125');
    expect(pageClientSrc).toContain('debouncedSearch');
    expect(audienceSrc).not.toContain('border-success-border');
    expect(readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesFilters.tsx'), 'utf8')).toContain('id="communication-notices-search"');
    expect(readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNoticesSemanticTable.tsx'), 'utf8')).toContain('aria-current={page === pageIndex ? \'page\' : undefined}');
  });
});
