import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.query_keys';
import { extractNotificationCenterArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterEnvelope';

const LEAF_DIR = resolve(__dirname, '..');

describe('communication_notification_center audit regressions', () => {
  it('encodes dynamic path params in Rule 11 API config', () => {
    expect(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.retry('n/1?x=2')).toContain('n%2F1%3Fx%3D2');
    expect(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.updateTemplate('t/2')).toContain('t%2F2');
    expect(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.topUpWallet('l/3')).toContain('l%2F3');
  });

  it('scopes query keys and extracts arrays locally', () => {
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedLists(scope)).toContain('t1');
    expect(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS.scopedWallets(scope)).toContain('u1');
    expect(extractNotificationCenterArray({ data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
  });

  it('removes cross-imports, barrel re-export, and z-50 hazards', () => {
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center.api.ts'), 'utf8');
    const tmplApiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center_templates.api.ts'), 'utf8');
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const logsSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterLogsTable.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    expect(apiSource).not.toContain('extractSuperadminArray');
    expect(apiSource).not.toContain('export {');
    expect(tmplApiSource).not.toContain('extractSuperadminArray');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(logsSource).not.toContain('SuperadminTablePagination');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });

  it('enforces scope="col" on all 21 table headers, dialog a11y, safe API errors, and EN/HI parity', () => {
    const logsSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterLogsTable.tsx'), 'utf8');
    const usageSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterUsageView.tsx'), 'utf8');
    const walletSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationTenantWalletView.tsx'), 'utf8');
    const apiSrc = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center.api.ts'), 'utf8');
    const tmplApiSrc = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center_templates.api.ts'), 'utf8');
    const notFoundSrc = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');

    expect((logsSrc.match(/scope="col"/g) ?? []).length).toBe(7);
    expect((usageSrc.match(/scope="col"/g) ?? []).length).toBe(6);
    expect((walletSrc.match(/scope="col"/g) ?? []).length).toBe(8);
    expect(walletSrc).toContain('aria-modal="true"');
    expect(walletSrc).toContain('role="dialog"');
    expect(walletSrc).toContain("e.key === 'Escape'");
    expect(walletSrc).toContain('intentKeysRef');

    expect(apiSrc).toContain('safeApiError');
    expect(tmplApiSrc).toContain('safeApiError');
    expect(notFoundSrc).toContain("getTranslations('SUPERADMIN_NOTIFICATION_CENTER')");
    expect(notFoundSrc).toContain('min-h-11');

    const en = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_communication_notification_center_en.json'), 'utf8'));
    const hi = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_communication_notification_center_hi.json'), 'utf8'));
    expect(Object.keys(en.SUPERADMIN_NOTIFICATION_CENTER).sort()).toEqual(
      Object.keys(hi.SUPERADMIN_NOTIFICATION_CENTER).sort(),
    );
  });

  it('uses valid Tailwind v3 classes, progressbar a11y, Escape handlers, safe retry catch, and status-preserving errors', () => {
    const usageSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterUsageView.tsx'), 'utf8');
    const boundarySrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterSectionBoundary.tsx'), 'utf8');
    const logsSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterLogsTable.tsx'), 'utf8');
    const overviewSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterOverview.tsx'), 'utf8');
    const composeSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterComposeModal.tsx'), 'utf8');
    const detailSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterDetailModal.tsx'), 'utf8');
    const tmplModalSrc = readFileSync(resolve(LEAF_DIR, 'components/SuperadminCommunicationNotificationCenterTemplateModal.tsx'), 'utf8');
    const apiSrc = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center.api.ts'), 'utf8');
    const tmplApiSrc = readFileSync(resolve(LEAF_DIR, 'api/superadmin_communication_notification_center_templates.api.ts'), 'utf8');

    expect(usageSrc).not.toContain('sa-w-');
    expect(usageSrc).toContain('role="progressbar"');
    expect(boundarySrc).not.toContain('border-danger-border');
    expect(logsSrc).not.toContain('min-w-18');
    expect(logsSrc).toContain('safePage');
    expect(overviewSrc).toContain('role="button"');
    expect(overviewSrc).toContain('catch {');
    expect(logsSrc).toContain('catch {');
    expect(detailSrc).toContain('catch {');
    expect(composeSrc).toContain("e.key === 'Escape'");
    expect(composeSrc).toContain('idempotencyKeyRef');
    expect(detailSrc).toContain("e.key === 'Escape'");
    expect(tmplModalSrc).toContain("e.key === 'Escape'");
    expect(tmplModalSrc).toContain('idempotencyKeyRef');
    expect(apiSrc).toContain('toRequestError');
    expect(tmplApiSrc).toContain('toRequestError');
  });
});
