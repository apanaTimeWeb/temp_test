/* @vitest-environment jsdom */
// RESPONSIBILITY: Regression tests covering billing_invoices audit repairs (mapper parity, barrel removal, CSV neutralization, modal stacking, KPI filters, retry-safe idempotency).
import { describe, expect, it, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  computeInvoiceGstSplit,
  normalizeBillingInvoice,
  toCreateInvoicePayload,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesMappers';
import { downloadSuperadminInvoicesCsv } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesExportUtils';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';

const MODULE_ROOT = resolve(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_billing/billing_invoices',
);

const readModule = (rel: string) => readFileSync(resolve(MODULE_ROOT, rel), 'utf8');

function readBlobAsText(blob: Blob): Promise<string> {
  return new Promise((resolveText, rejectText) => {
    const reader = new FileReader();
    reader.onload = () => resolveText(String(reader.result ?? ''));
    reader.onerror = () => rejectText(reader.error ?? new Error('FileReader failed'));
    reader.readAsText(blob);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('billing_invoices audit regressions', () => {
  it('maps create-invoice payloads to strict backend DTO contract', () => {
    const sample: SuperadminBillingInvoiceSample = {
      id: 'INV-2026-0042',
      libraryId: '11111111-2222-3333-4444-555555555555',
      tenant: 'City Central Library',
      date: '19 Dec 2026',
      amount: 17700,
      subtotal: 15000,
      discount: 0,
      igst: 2700,
      status: 'Paid',
      method: 'Card',
      gateway: 'Stripe',
      gst: 'SHORT',
      billingCycle: 'Annual',
    };
    const payload = toCreateInvoicePayload(sample);
    expect(payload.invoiceId).toBe('INV-2026-0042');
    expect(payload.libraryId).toBe('11111111-2222-3333-4444-555555555555');
    expect(payload.taxType).toBe('inter');
    expect(payload.billingCycle).toBe('Annual');
    expect(payload.gateway).toBe('Stripe');
    expect(payload.gst).toBeUndefined();

    const nonUuid = toCreateInvoicePayload({ ...sample, libraryId: 'not-a-uuid', igst: 0, cgst: 1350, sgst: 1350 });
    expect(nonUuid.libraryId).toBeUndefined();
    expect(nonUuid.taxType).toBe('intra');
  });

  it('normalizes backend invoice records and strips invalid gateways', () => {
    expect(normalizeBillingInvoice(null)).toBeNull();
    expect(normalizeBillingInvoice({})).toBeNull();
    const normalized = normalizeBillingInvoice({
      id: 'uuid-123',
      invoiceNumber: 'INV-2026-0009',
      tenant: 'Apex Library',
      amount: 1180,
      status: 'Paid',
      method: 'UPI',
      gateway: 'UnknownGateway',
    });
    expect(normalized?.id).toBe('INV-2026-0009');
    expect(normalized?.backendId).toBe('uuid-123');
    expect(normalized?.gateway).toBeUndefined();
  });

  it('neutralizes CSV formula cells and omits barrel re-exports in ExportUtils', async () => {
    const src = readModule('utils/SuperadminBillingInvoicesExportUtils.ts');
    expect(src).not.toContain('printSuperadminInvoicesRoster');
    const captured: Blob[] = [];
    const origCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const origRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: (obj: Blob | MediaSource) => {
        if (obj instanceof Blob) captured.push(obj);
        return 'blob:test';
      },
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: () => undefined,
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    try {
      downloadSuperadminInvoicesCsv([
        {
          id: '=cmd|calc',
          tenant: '@evil',
          date: '19 Dec 2026',
          amount: 1000,
          status: 'Paid',
          method: 'UPI',
          gst: '+123',
        },
      ]);
      expect(captured).toHaveLength(1);
      const text = await readBlobAsText(captured[0]);
      expect(text).toContain('"\'=cmd|calc"');
      expect(text).toContain('"\'@evil"');
      expect(text).toContain('"\'+123"');
    } finally {
      if (origCreate) Object.defineProperty(URL, 'createObjectURL', origCreate);
      else delete (URL as unknown as Record<string, unknown>).createObjectURL;
      if (origRevoke) Object.defineProperty(URL, 'revokeObjectURL', origRevoke);
      else delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
    }
  });

  it('enforces z-30, bg-overlay, Escape close, and aria-labelledby on all modals', () => {
    const modals = [
      'components/SuperadminBillingCreateInvoiceModal.tsx',
      'components/SuperadminBillingCreditNoteModal.tsx',
      'components/SuperadminBillingInvoiceDetailModal.tsx',
      'components/SuperadminPaymentFailureRulesModal.tsx',
      'components/SuperadminBillingInvoicesMarkPaidModal.tsx',
      'components/SuperadminBillingInvoicesAutoGenerateModal.tsx',
    ];
    for (const file of modals) {
      const src = readModule(file);
      expect(src, file).toContain('z-30');
      expect(src, file).not.toContain('z-50');
      expect(src, file).not.toContain('z-40');
      expect(src, file).toContain('bg-overlay');
      expect(src, file).toContain('aria-labelledby');
    }
    expect(readModule('hooks/useSuperadminBillingInvoicesModalA11y.ts')).toContain("event.key === 'Escape'");
    expect(readModule('hooks/useSuperadminBillingInvoicesModalA11y.ts')).toContain("event.key !== 'Tab'");
    expect(readModule('hooks/useSuperadminBillingInvoicesModalA11y.ts')).toContain('beforeunload');
    for (const file of modals) {
      expect(readModule(file), file).toContain('useSuperadminBillingInvoicesModalA11y');
      expect(readModule(file), file).toContain('useTranslations(');
    }
    expect(readModule('hooks/useSuperadminBillingCreateInvoiceForm.ts')).toContain('zodResolver');
    expect(readModule('hooks/useSuperadminBillingCreateInvoiceForm.ts')).toContain('useSuperadminBillingInvoicesConfirm');
    expect(readModule('components/SuperadminBillingCreditNoteModal.tsx')).toContain('zodResolver');
    expect(readModule('components/SuperadminBillingInvoicesMarkPaidModal.tsx')).toContain('zodResolver');
    expect(readModule('components/SuperadminBillingInvoicesAutoGenerateModal.tsx')).toContain('SUPERADMIN_AUTO_GENERATE_SCHEMA');
    expect(readModule('components/SuperadminPaymentFailureRulesModal.tsx')).toContain('SUPERADMIN_FAILURE_POLICY_SCHEMA');
  });

  it('wires interactive Rule 70 KPI filters, semantic progress bars, section boundaries, and retry-safe idempotency', () => {
    const kpis = readModule('components/SuperadminBillingInvoicesKpiCards.tsx');
    expect(kpis).not.toContain('sa-w-');
    expect(kpis).toContain('<progress');
    expect(kpis).toContain('aria-pressed');

    const page = readModule('components/SuperadminBillingInvoicesPageClient.tsx');
    expect(page).toContain('SuperadminBillingInvoicesSectionBoundary');
    expect(page).toContain('SuperadminBillingInvoicesPrintUtils');
    expect(page).toContain('resetCreateIntent');
    expect(page).toContain('resetCreditNoteIntent');
    expect(page).toContain('resetMarkPaidIntent');
    expect(page).toContain('resetAutoGenerateIntent');
    expect(page).toContain('hideFilter');
    expect(page).toContain('SuperadminBillingInvoicesMarkPaidModal');
    expect(page).toContain('SuperadminBillingInvoicesAutoGenerateModal');

    const policyHook = readModule('hooks/useSuperadminPaymentFailurePolicy.ts');
    expect(policyHook).toContain('idempKeyRef.current ?? createIdempotencyKey()');
    expect(policyHook).toContain('resetSaveIntent');
    expect(policyHook).toContain("useTranslations('SUPERADMIN_BILLING')");

    expect(page).not.toContain('error.message');
    expect(readModule('components/SuperadminBillingCreditNoteModal.tsx')).not.toContain('err.message');
    expect(readModule('hooks/useSuperadminBillingCreateInvoiceForm.ts')).not.toContain('err.message');
    expect(readModule('api/superadmin_billing_invoices.api.ts')).toContain('Unexpected response envelope');
    expect(readModule('utils/SuperadminBillingInvoicesExportUtils.ts')).toContain('escapeExcelCell');
    expect(readModule('utils/SuperadminBillingInvoicesPrintUtils.ts')).toContain("replaceAll(\"'\", '&#39;')");
    expect(readModule('utils/SuperadminBillingInvoicePrintHtml.ts')).toContain("replaceAll(\"'\", '&#39;')");
    expect(readModule('hooks/useSuperadminBillingInvoicesConfirm.ts')).toContain('fixed inset-0 z-30');
    expect(readModule('not-found.tsx')).toContain("getTranslations('SUPERADMIN_BILLING')");

    const enJson = JSON.parse(readModule('locales/superadmin_billing_overview_en.json')) as {
      SUPERADMIN_BILLING: Record<string, Record<string, string>>;
    };
    const hiJson = JSON.parse(readModule('locales/superadmin_billing_overview_hi.json')) as {
      SUPERADMIN_BILLING: Record<string, Record<string, string>>;
    };
    for (const ns of ['VALIDATION', 'COPY', 'INVOICES']) {
      expect(Object.keys(enJson.SUPERADMIN_BILLING[ns]).sort()).toEqual(
        Object.keys(hiJson.SUPERADMIN_BILLING[ns]).sort(),
      );
    }
  });

  it('computes exact paise GST split matching backend basis-points rounding', () => {
    const intra = computeInvoiceGstSplit({ subtotal: 105, discount: 0, taxType: 'intra' });
    expect(intra.cgst).toBe(9.45);
    expect(intra.sgst).toBe(9.45);
    expect(intra.totalAmount).toBe(123.9);

    const inter = computeInvoiceGstSplit({ subtotal: 105, discount: 0, taxType: 'inter' });
    expect(inter.igst).toBe(18.9);
    expect(inter.totalAmount).toBe(123.9);
  });

  it('enforces aria-sort, id/name attrs, localized policy conditions, and status-aware errors', () => {
    expect(readModule('components/SuperadminBillingInvoicesSemanticTable.tsx')).toContain('aria-sort=');
    const filter = readModule('components/SuperadminBillingInvoicesFilterBar.tsx');
    expect(filter).toContain('id="billing-invoices-search"');
    expect(filter).toContain('id="billing-invoices-status"');
    expect(filter).toContain('id="billing-invoices-method"');
    expect(readModule('components/SuperadminBillingInvoicesPageClient.tsx')).toContain('id="billing-invoices-page-size"');
    expect(readModule('components/SuperadminBillingInvoicesPageClient.tsx')).toContain('LOAD_ERROR_403');
    expect(readModule('components/SuperadminPaymentFailureRulesModal.tsx')).toContain('POLICY_COND_1_TITLE');
    expect(readModule('components/SuperadminBillingCreditNoteModal.tsx')).toContain('CREDIT_NOTE_NO_BALANCE');
    expect(readModule('hooks/useSuperadminPaymentFailurePolicy.ts')).toContain('existing?.retryIntervalHours');
  });
});
