import { fetchAdminFinanceRefunds } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { ADMIN_FINANCE_REFUNDS_API } from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import { AdminFinanceRefundDetailModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDetailModal';
import { AdminFinanceRefundDisburseModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import { AdminFinanceRefundsTable } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsTable';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import {
  NON_LATIN_PDF_FALLBACK_NOTICE,
  buildRefundPdfBlob,
  buildRefundPdfDocument,
  buildWhatsAppLink,
  wrapPdfText,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsPdfCore';
import {
  filterRefundsByScope,
  mapAdminFinanceRefund,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import { mswTestServer } from '@/app/frontend_admin/test/mswServer';
import { fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

async function parseAndVerifyPdf(blob: Blob): Promise<{
  pageCount: number;
  kidsCount: number;
  infoBody: string;
  combinedStreams: string;
}> {
  const buffer = typeof blob.arrayBuffer === 'function'
    ? await blob.arrayBuffer()
    : await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read PDF blob'));
        reader.readAsArrayBuffer(blob);
      });
  const bytes = new Uint8Array(buffer);
  const decodeLatin1 = (slice: Uint8Array) => Array.from(slice, (byte) => String.fromCharCode(byte)).join('');
  const latin1 = decodeLatin1(bytes);
  const startsWithAscii = (offset: number, expected: string) =>
    decodeLatin1(bytes.slice(offset, offset + expected.length)) === expected;

  expect(startsWithAscii(0, '%PDF-1.4\n')).toBe(true);
  const startXrefMatch = latin1.match(/startxref\n(\d+)\n%%EOF\n$/);
  expect(startXrefMatch).not.toBeNull();
  const startXrefOffset = Number(startXrefMatch![1]);
  const xrefHeaderMatch = latin1.slice(startXrefOffset).match(/^xref\n0 (\d+)\n/);
  expect(xrefHeaderMatch).not.toBeNull();
  const size = Number(xrefHeaderMatch![1]);
  const xrefSection = latin1.slice(startXrefOffset, latin1.indexOf('trailer\n', startXrefOffset));
  const entries = [...xrefSection.matchAll(/^(\d{10}) (\d{5}) ([fn]) $/gm)];
  expect(entries).toHaveLength(size);
  expect(entries[0].slice(1, 4)).toEqual(['0000000000', '65535', 'f']);

  const objSlice = (objNum: number): string => {
    const start = Number(entries[objNum][1]);
    const end = objNum + 1 < size ? Number(entries[objNum + 1][1]) : startXrefOffset;
    return latin1.slice(start, end);
  };
  for (let objNum = 1; objNum < size; objNum += 1) {
    expect(entries[objNum][2]).toBe('00000');
    expect(entries[objNum][3]).toBe('n');
    expect(startsWithAscii(Number(entries[objNum][1]), `${objNum} 0 obj\n`)).toBe(true);
  }

  const pagesObj = objSlice(2);
  const countMatch = pagesObj.match(/\/Count (\d+)/);
  const kidsMatch = pagesObj.match(/\/Kids \[([^\]]+)\]/);
  expect(countMatch).not.toBeNull();
  expect(kidsMatch).not.toBeNull();
  const kidIds = [...kidsMatch![1].matchAll(/(\d+) 0 R/g)].map((m) => Number(m[1]));
  const pageCount = Number(countMatch![1]);
  expect(kidIds).toHaveLength(pageCount);

  const streams: string[] = [];
  for (const pageId of kidIds) {
    const pageBody = objSlice(pageId);
    expect(pageBody).toContain('/Parent 2 0 R');
    const contentMatch = pageBody.match(/\/Contents (\d+) 0 R/);
    expect(contentMatch).not.toBeNull();
    const contentId = Number(contentMatch![1]);
    const contentStart = Number(entries[contentId][1]);
    const contentBody = objSlice(contentId);
    const lengthMatch = contentBody.match(/\/Length (\d+) >>\nstream\n/);
    expect(lengthMatch).not.toBeNull();
    const streamStart = contentStart + contentBody.indexOf('stream\n') + 'stream\n'.length;
    const streamEnd = contentStart + contentBody.indexOf('\nendstream');
    expect(streamEnd - streamStart).toBe(Number(lengthMatch![1]));
    const streamBytes = bytes.slice(streamStart, streamEnd);
    for (const byte of streamBytes) expect(byte).toBeLessThanOrEqual(0x7e);
    streams.push(decodeLatin1(streamBytes));
  }

  const infoMatch = latin1.slice(startXrefOffset).match(/\/Info (\d+) 0 R/);
  expect(infoMatch).not.toBeNull();
  return {
    pageCount,
    kidsCount: kidIds.length,
    infoBody: objSlice(Number(infoMatch![1])),
    combinedStreams: streams.join('\n'),
  };
}

describe('AdminFinanceRefundDetailModal & Table Controls', () => {
  const mockRefund: AdminFinanceRefund = {
    id: 'ref-001',
    studentName: 'Aditi Rao',
    smartId: 'SL-DT-1002',
    studentPhone: '9876543220',
    exitDate: '2026-04-12',
    depositHeld: 2500,
    deductionAmount: 500,
    netRefund: 2000,
    status: 'approved',
    branchName: 'Downtown Central',
    paymentMethod: 'UPI (GPay)',
  };

  it('renders Notify Student and Download PDF in Refund Detail Modal', () => {
    render(
      <AdminFinanceRefundDetailModal
        refund={mockRefund}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Notify Student/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download PDF/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Print Voucher/i })).toBeTruthy();
  });

  it('renders voucher download and WhatsApp notify action triggers in Refunds table', () => {
    render(
      <AdminFinanceRefundsTable
        refunds={[mockRefund]}
        isPending={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onViewDetail={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText(/Download refund voucher for Aditi Rao/i).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/Send notification to Aditi Rao/i).length).toBeGreaterThanOrEqual(2);
  });

  it('opens disburse modal, accepts Transaction UTR and generates refund receipt', () => {
    const approvedRefund: AdminFinanceRefund = {
      id: 'REF-7801',
      studentName: 'Kunal Singhal',
      smartId: 'SL-2026-092',
      depositHeld: 2000,
      deductionAmount: 500,
      netRefund: 1500,
      status: 'approved',
      paymentMethod: 'UPI',
      branchName: 'Downtown Central',
    };
    const onConfirm = vi.fn();

    render(
      <AdminFinanceRefundDisburseModal
        refund={approvedRefund}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmDisburse={onConfirm}
      />,
    );

    expect(screen.getByText('Record Refund Transfer')).toBeDefined();
    expect(screen.getByText('₹1,500.00')).toBeDefined();

    const utrInput = screen.getByLabelText(/Transaction UTR/i);
    fireEvent.change(utrInput, { target: { value: '410982349120' } });

    const submitBtn = screen.getByTestId('admin-confirm-refund-transfer-btn');
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalledWith(
      'REF-7801',
      expect.objectContaining({
        transactionUtr: '410982349120',
        paymentMethod: 'UPI Transfer',
        receiptNumber: expect.stringContaining('RCT-REF-'),
      }),
    );
  });

  it('converts minor-unit refunds accurately in disburse modal and avoids hardcoded fake fallbacks in detail modal', () => {
    const minorRefund: AdminFinanceRefund = {
      id: 'REF-MINOR-1',
      studentName: 'Aarav Patel',
      smartId: 'SL-9001',
      depositHeld: 250000,
      deductionAmount: 50000,
      netRefund: 200000,
      currencyCode: 'INR',
      amountUnit: 'minor',
      status: 'processed',
      branchName: 'Main Branch',
    };

    const { rerender } = render(
      <AdminFinanceRefundDisburseModal
        refund={minorRefund}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmDisburse={vi.fn()}
      />,
    );
    expect(screen.getByText('₹2,000.00')).toBeDefined();

    rerender(
      <AdminFinanceRefundDetailModal
        refund={minorRefund}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByText('412398572104')).toBeNull();
  });

  it('normalizes DISBURSED status, preserves undefined contacts instead of fake fallbacks, and filters by real dates', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost');
    mswTestServer.use(
      http.get(ADMIN_FINANCE_REFUNDS_API.LIST, () =>
        HttpResponse.json({
          success: true,
          message: 'Refunds fetched.',
          data: [
            {
              id: 'ref-db-1',
              studentName: 'Riya Verma',
              smartId: 'MEM-101',
              depositHeldMinor: 200000,
              deductionAmountMinor: 0,
              refundAmountMinor: 200000,
              currencyCode: 'INR',
              amountUnit: 'minor',
              status: 'DISBURSED',
              processedDate: '2026-04-10',
              branchId: 'branch-1',
              branchName: 'North Wing',
            },
            {
              id: 'ref-db-2',
              studentName: 'Karan Mehta',
              smartId: 'MEM-102',
              depositHeldMinor: 150000,
              deductionAmountMinor: 0,
              refundAmountMinor: 150000,
              currencyCode: 'INR',
              amountUnit: 'minor',
              status: 'REQUESTED',
              exitDate: '2026-03-01',
              branchId: 'branch-2',
              branchName: 'South Wing',
            },
          ],
          requestId: 'req-refunds-regression',
        }),
      ),
    );

    const rows = await fetchAdminFinanceRefunds({ branchId: 'ALL', limit: 100 });
    expect(rows.map((r) => r.status)).toEqual(['processed', 'pending']);

    const mapped = rows.map(mapAdminFinanceRefund);
    expect(mapped[0].studentPhone).toBeUndefined();
    expect(mapped[0].studentEmail).toBeUndefined();

    const scoped = filterRefundsByScope(mapped, {
      selectedBranchId: 'ALL',
      selectedBranch: null,
      isAllBranches: false,
      timeRange: 'custom',
      customStartDate: '2026-04-01',
      customEndDate: '2026-04-30',
      statusFilter: 'all',
      search: '',
    });
    expect(scoped.timeFiltered.map((r) => r.id)).toEqual(['ref-db-1']);
    vi.unstubAllEnvs();
  });

  it('builds a valid %PDF-1.4 document with exact byte offsets for xref, startxref, and stream length', async () => {
    const result = buildRefundPdfDocument({
      title: 'SMART LIBRARY - REFUND VOUCHER',
      subtitle: 'Branch: Main (₹) | Treasury',
      meta: [
        { label: 'Voucher Ref ID', value: 'REF-BYTE-001' },
        { label: 'Student Name', value: 'Aditi Rao (\u0905\u0926\u093F\u0924\u093F)' },
      ],
      items: [
        { desc: 'Security Deposit Held', amount: 'INR ₹2,500' },
        { desc: 'Deductions', amount: '-INR ₹500' },
      ],
      totals: { label: 'NET REFUND DISBURSED', value: 'INR ₹2,000' },
      footer: 'Verified refund receipt (UTF-8 byte parity check).',
    });
    expect(result.hasNonLatinFallback).toBe(true);
    expect(result.pageCount).toBe(1);
    expect(buildRefundPdfBlob({
      title: 'SINGLE',
      subtitle: 'ASCII',
      meta: [],
      items: [],
      totals: { label: 'TOTAL', value: '0' },
      footer: 'ok',
    })).toBeInstanceOf(Blob);

    const parsed = await parseAndVerifyPdf(result.blob);
    expect(parsed.pageCount).toBe(1);
    expect(parsed.infoBody).toContain(NON_LATIN_PDF_FALLBACK_NOTICE);
    expect(parsed.infoBody).toContain('NotoSansDevanagari-Regular.ttf');
    expect(parsed.combinedStreams).toContain('INR 2,500');
    expect(parsed.combinedStreams).toContain('Aditi Rao \\(?\\)');
    expect(parsed.combinedStreams).toContain('ASCII fallback; use HTML Print for native Devanagari');
  });

  it('paginates >60 refund voucher items cleanly with valid /Kids, /Parent, and xref byte offsets', async () => {
    const items = Array.from({ length: 65 }, (_, idx) => ({
      desc: `Security deposit adjustment line item ${idx + 1} for audit ledger verification`,
      amount: `₹${(idx + 1) * 50}`,
    }));
    const result = buildRefundPdfDocument({
      title: 'MULTI PAGE REFUND VOUCHER',
      subtitle: 'Branch: Main \u2014 Clearance Division',
      meta: [{ label: 'Voucher Ref ID', value: 'REF-MULTI-01' }],
      items,
      totals: { label: 'NET REFUND', value: '₹107,250' },
      footer: 'Multi-page clearance voucher audit copy.',
    });
    expect(result.hasNonLatinFallback).toBe(false);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);

    const parsed = await parseAndVerifyPdf(result.blob);
    expect(parsed.pageCount).toBe(result.pageCount);
    expect(parsed.kidsCount).toBe(result.pageCount);
    expect(parsed.combinedStreams).toContain(`Page 1 of ${result.pageCount}`);
    expect(parsed.combinedStreams).toContain(`Page ${result.pageCount} of ${result.pageCount}`);
    expect(parsed.combinedStreams).toContain('Rs. 107,250');
  });

  it('word-wraps long lines (>100 chars) cleanly in refund vouchers', async () => {
    const longDesc = 'Security deposit refund deduction settlement covering locker key replacement, damaged study lamp bulb, overdue reference textbook fine, and pending late return balance';
    const longToken = 'R'.repeat(125);
    expect(longDesc.length).toBeGreaterThan(100);
    for (const ln of wrapPdfText(longDesc, 66)) expect(ln.length).toBeLessThanOrEqual(66);
    for (const ln of wrapPdfText(longToken, 66)) expect(ln.length).toBeLessThanOrEqual(66);

    const result = buildRefundPdfDocument({
      title: 'WRAP CHECK VOUCHER',
      subtitle: 'Branch: South',
      meta: [{ label: 'Reference', value: longToken }],
      items: [{ desc: longDesc, amount: '₹1,200' }],
      totals: { label: 'NET', value: '₹1,200' },
      footer: longDesc,
    });
    const parsed = await parseAndVerifyPdf(result.blob);
    const lines = [...parsed.combinedStreams.matchAll(/\(([^)]*)\) Tj/g)].map((m) => m[1]);
    expect(lines.length).toBeGreaterThan(6);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(92);
  });

  it('opens WhatsApp popup with international-safe phone (no hardcoded 91 prepend), noopener,noreferrer, and guards blank phone', () => {
    expect(buildWhatsAppLink('+1 415 555 2671', 'Hi')).toBe('https://wa.me/14155552671?text=Hi');
    expect(buildWhatsAppLink('+44 7911 123456', 'Hi')).toBe('https://wa.me/447911123456?text=Hi');
    expect(buildWhatsAppLink('00447911123456', 'Hi')).toBe('https://wa.me/447911123456?text=Hi');
    expect(buildWhatsAppLink('+91 98765 43220', 'Hi')).toBe('https://wa.me/919876543220?text=Hi');
    expect(buildWhatsAppLink('9876543220', 'Hi')).toBe('https://wa.me/9876543220?text=Hi');
    expect(buildWhatsAppLink('', 'Hi')).toBe('https://wa.me/?text=Hi');

    const detailPopup = { opener: {} as Window | null } as unknown as Window;
    const tablePopup = { opener: {} as Window | null } as unknown as Window;
    const openSpy = vi
      .spyOn(window, 'open')
      .mockReturnValueOnce(detailPopup)
      .mockReturnValueOnce(tablePopup);

    try {
      const intlRefund: AdminFinanceRefund = { ...mockRefund, studentPhone: '+44 7911 123456' };
      const { unmount, rerender } = render(
        <AdminFinanceRefundDetailModal
          refund={intlRefund}
          isOpen={true}
          onClose={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /Notify Student/i }));
      expect(openSpy).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('https://wa.me/447911123456?text='),
        '_blank',
        'noopener,noreferrer',
      );
      expect(detailPopup.opener).toBeNull();

      rerender(
        <AdminFinanceRefundDetailModal
          refund={{ ...mockRefund, studentPhone: '' }}
          isOpen={true}
          onClose={vi.fn()}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /Notify Student/i }));
      expect(openSpy).toHaveBeenCalledTimes(1);
      unmount();

      render(
        <AdminFinanceRefundsTable
          refunds={[mockRefund]}
          isPending={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
          onViewDetail={vi.fn()}
        />,
      );
      fireEvent.click(screen.getAllByLabelText(/Send notification to Aditi Rao/i)[0]!);
      expect(openSpy).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('https://wa.me/9876543220?text='),
        '_blank',
        'noopener,noreferrer',
      );
      expect(tablePopup.opener).toBeNull();
    } finally {
      openSpy.mockRestore();
    }
  });
});
