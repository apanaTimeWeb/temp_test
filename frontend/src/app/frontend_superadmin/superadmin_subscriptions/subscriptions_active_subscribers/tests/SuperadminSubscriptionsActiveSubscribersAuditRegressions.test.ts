// RESPONSIBILITY: Regression tests covering Rule 11 exports, leaf-local envelope unwrapping, session-scoped keys, 300ms debounce, and export XSS/CSV safety.
// FLOW: Test runner -> SuperadminSubscriptionsActiveSubscribersAuditRegressions.test.ts -> module units.
/* @vitest-environment jsdom */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import * as urlConfig from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.query_keys';
import { ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/hooks/useSuperadminSubscriptionsActiveSubscribersDebounce';
import {
  unwrapActiveSubscribersArray,
  unwrapActiveSubscribersObject,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersEnvelope';
import {
  downloadSuperadminSubscriptionsCsv,
  downloadSuperadminSubscriptionsExcel,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersExportUtils';

function readBlobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsText(blob);
  });
}

describe('subscriptions_active_subscribers audit regressions', () => {
  it('enforces Rule 11: url_config exposes strictly _ROUTES and _API exports', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API',
      'SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTES',
    ]);
  });

  it('unwraps canonical ApiResponse envelopes cleanly with leaf-local helpers', () => {
    const objEnvelope = { success: true, data: { items: [{ id: '1' }], total: 1 } };
    expect(unwrapActiveSubscribersObject(objEnvelope)).toEqual({ items: [{ id: '1' }], total: 1 });
    expect(unwrapActiveSubscribersArray<{ id: string }>(objEnvelope)).toEqual([{ id: '1' }]);
    expect(unwrapActiveSubscribersObject(null)).toBeNull();
    expect(unwrapActiveSubscribersArray('bad')).toBeNull();
  });

  it('scopes cache keys by tenant, branch, and user', () => {
    const scope = { tenantId: 't-1', branchId: 'b-2', userId: 'u-3' };
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.scopedList(scope, { page: 1 })).toEqual([
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_active_subscribers',
      't-1',
      'b-2',
      'u-3',
      'list',
      { page: 1 },
    ]);
    expect(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_QUERY_KEYS.scopedDetail(scope, 'sub-9')).toEqual([
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_active_subscribers',
      't-1',
      'b-2',
      'u-3',
      'detail',
      'sub-9',
    ]);
  });

  it('enforces >= 300ms search debounce constant', () => {
    expect(ACTIVE_SUBSCRIBERS_SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('escapes formula injection in CSV export and HTML in Excel export', async () => {
    const capturedBlobs: Blob[] = [];
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      capturedBlobs.push(blob as Blob);
      return 'blob:test';
    });
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      const malicious = [
        {
          id: 'sub-xss',
          tenant: '=cmd|"/C calc"!A0 <script>alert(1)</script>',
          plan: 'Enterprise',
          cycle: 'Monthly' as const,
          mrr: 4999,
          status: 'Paid' as const,
          billingContact: '+Admin',
          phone: '9876543210',
          email: 'ops@example.com',
        },
      ];

      downloadSuperadminSubscriptionsCsv(malicious, 'test.csv');
      const csvText = await readBlobText(capturedBlobs[0]);
      expect(csvText).toContain(`"'=cmd|""/C calc""!A0 <script>alert(1)</script>"`);
      expect(csvText).toContain(`"'+Admin"`);

      downloadSuperadminSubscriptionsExcel(malicious, 'test.xls', 'en-IN');
      const xlsText = await readBlobText(capturedBlobs[1]);
      expect(xlsText).not.toContain('<script>alert(1)</script>');
      expect(xlsText).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(xlsText).toContain('₹4,999.00');
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
      clickSpy.mockRestore();
    }
  });

  it('prevents raw error leaks, enforces semantic tokens, and hardens print HTML escaping', () => {
    const leafDir = resolve(__dirname, '..');
    const read = (rel: string) => readFileSync(resolve(leafDir, rel), 'utf8');
    expect(read('api/superadmin_subscriptions_active_subscribers.api.ts')).not.toContain('message?: unknown');
    expect(read('hooks/useSuperadminSubscriptionsActiveSubscribers.ts')).not.toContain('.error.message');
    expect(read('hooks/useSuperadminSubscriptionsActiveSubscribers.ts')).not.toContain('err.message');
    expect(read('utils/SuperadminSubscriptionsActiveSubscribersPrintUtils.ts')).toContain("&#39;");
    expect(read('not-found.tsx')).toContain('min-h-11');
    expect(read('components/SuperadminSubscriptionsActiveSubscribersErrorFallback.tsx')).toContain('min-h-11');
    for (const rel of [
      'not-found.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersColumns.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersErrorFallback.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersFilterToolbar.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersKpis.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersPageClient.tsx',
      'components/SuperadminSubscriptionsActiveSubscribersSectionBoundary.tsx',
      'components/SuperadminSubscriptionsBulkWhatsAppQueue.tsx',
      'hooks/useSuperadminSubscriptionsActiveSubscribersConfirm.ts',
    ]) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/secondary`).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
      expect(src, `${rel} bare ring-primary`).not.toMatch(/\bring-primary\b/);
      expect(src, `${rel} bare border-danger`).not.toMatch(/\bborder-danger(?!-border)\b/);
    }
  });
});
