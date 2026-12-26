import { AdminFinancePaymentInvoiceModal } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentInvoiceModal';
import { AdminFinancePaymentReceiptModal } from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentReceiptModal';
import type { AdminFinancePayment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import { calculateInvoiceAmounts } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinanceInvoiceCalculations';
import { matchesAdminFinancePaymentDateRange } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';
import {
  buildSimplePdfBlob,
  buildWhatsAppLink,
  formatCleanPhoneNumber,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPdf';
import {
  NON_LATIN_PDF_FALLBACK_NOTICE,
  buildSimplePdfDocument,
  wrapPdfText,
} from '@/app/frontend_admin/admin_finance/finance_payments/utils/adminFinancePaymentsPdfCore';
import { fireEvent, render, screen } from '@testing-library/react';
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

describe('AdminFinancePayments PDF & WhatsApp utilities', () => {
  it('generates a valid %PDF-1.4 Blob', async () => {
    const blob = buildSimplePdfBlob({
      title: 'TEST TITLE',
      subtitle: 'Test Subtitle',
      meta: [{ label: 'Field 1', value: 'Value 1' }],
      items: [{ desc: 'Item 1', amount: 'INR 1,000' }],
      totals: { label: 'TOTAL', value: 'INR 1,000' },
      footer: 'Test Footer',
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(100);

    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
    const text = new TextDecoder().decode(arrayBuffer);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.includes('TEST TITLE')).toBe(true);
    expect(text.includes('%%EOF')).toBe(true);
  });

  it('sanitizes Devanagari and non-ASCII glyphs while keeping exact PDF xref byte offsets', async () => {
    const devanagariName = '\u0930\u093E\u092E \u0915\u0941\u092E\u093E\u0930';
    const devanagariDesc = '\u092E\u093E\u0938\u093F\u0915 \u0936\u0941\u0932\u094D\u0915';
    const result = buildSimplePdfDocument({
      title: `RECEIPT (${devanagariName})`,
      subtitle: 'Branch: Main \u2014 \u20B91,500',
      meta: [
        { label: 'Student', value: `${devanagariName}\nLine2\\Test` },
      ],
      items: [{ desc: devanagariDesc, amount: 'INR \u20B91,500' }],
      totals: { label: 'TOTAL', value: '\u20B91,500' },
      footer: 'Safe ASCII PDF stream check.',
    });
    expect(result.hasNonLatinFallback).toBe(true);
    expect(result.pageCount).toBe(1);

    const parsed = await parseAndVerifyPdf(result.blob);
    expect(parsed.pageCount).toBe(1);
    expect(parsed.infoBody).toContain(NON_LATIN_PDF_FALLBACK_NOTICE);
    expect(parsed.infoBody).toContain('NotoSansDevanagari-Regular.ttf');
    expect(parsed.combinedStreams).toContain('INR 1,500');
    expect(parsed.combinedStreams).toContain('Rs. 1,500');
    expect(parsed.combinedStreams).toContain('Line2\\\\Test');
    expect(parsed.combinedStreams).toContain('ASCII fallback; use HTML Print for native Devanagari');
  });

  it('paginates >60 line items across multiple pages with valid xref byte offsets and parent refs', async () => {
    const items = Array.from({ length: 65 }, (_, idx) => ({
      desc: `Reading room monthly desk fee batch line item number ${idx + 1}`,
      amount: `INR ${(idx + 1) * 100}`,
    }));
    const result = buildSimplePdfDocument({
      title: 'MULTI PAGE LEDGER RECEIPT',
      subtitle: 'Branch: Central \u2014 \u20B965,000',
      meta: [{ label: 'Student', value: 'Aarav Sharma' }],
      items,
      totals: { label: 'GRAND TOTAL', value: '\u20B965,000' },
      footer: 'Multi-page verification footer.',
    });
    expect(result.hasNonLatinFallback).toBe(false);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);

    const parsed = await parseAndVerifyPdf(result.blob);
    expect(parsed.pageCount).toBe(result.pageCount);
    expect(parsed.kidsCount).toBe(result.pageCount);
    expect(parsed.combinedStreams).toContain(`Page 1 of ${result.pageCount}`);
    expect(parsed.combinedStreams).toContain(`Page ${result.pageCount} of ${result.pageCount}`);
    expect(parsed.combinedStreams).toContain('Rs. 65,000');
  });

  it('word-wraps long lines (>100 chars) cleanly within column max width', async () => {
    const longDesc = 'Library reading room subscription renewal including dedicated locker, high-speed fiber Wi-Fi, AC quiet zone access, and extended examination hours for the semester';
    const longToken = 'X'.repeat(130);
    expect(longDesc.length).toBeGreaterThan(100);
    for (const ln of wrapPdfText(longDesc, 66)) expect(ln.length).toBeLessThanOrEqual(66);
    for (const ln of wrapPdfText(longToken, 66)) expect(ln.length).toBeLessThanOrEqual(66);

    const result = buildSimplePdfDocument({
      title: 'WORD WRAP CHECK',
      subtitle: 'Branch: North',
      meta: [{ label: 'Reference', value: longToken }],
      items: [{ desc: longDesc, amount: 'INR 4,500' }],
      totals: { label: 'TOTAL', value: 'INR 4,500' },
      footer: longDesc,
    });
    const parsed = await parseAndVerifyPdf(result.blob);
    expect(parsed.pageCount).toBe(1);
    const lines = [...parsed.combinedStreams.matchAll(/\(([^)]*)\) Tj/g)].map((m) => m[1]);
    expect(lines.length).toBeGreaterThan(6);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(92);
  });

  it('cleans 10-digit Indian phone numbers to 91XXXXXXXXXX', () => {
    expect(formatCleanPhoneNumber('9876543210')).toBe('919876543210');
    expect(formatCleanPhoneNumber('+91 98765-43210')).toBe('919876543210');
    expect(formatCleanPhoneNumber('09876543210')).toBe('09876543210');
    expect(formatCleanPhoneNumber('')).toBe('');
    expect(formatCleanPhoneNumber(undefined)).toBe('');
  });

  it('constructs WhatsApp URL with pre-filled phone number and message', () => {
    const url = buildWhatsAppLink('9876543210', 'Hello Aarav');
    expect(url).toContain('https://wa.me/919876543210?text=Hello%20Aarav');

    const urlNoPhone = buildWhatsAppLink(undefined, 'Generic Msg');
    expect(urlNoPhone).toBe('https://wa.me/?text=Generic%20Msg');
  });
});

describe('AdminFinancePaymentInvoiceModal Controls', () => {
  const mockPayment: AdminFinancePayment = {
    id: 'pay-001',
    receiptNumber: 'REC-2026-1042',
    date: '2026-04-14',
    studentName: 'Aarav Sharma',
    smartId: 'SL-DT-1001',
    studentPhone: '9876543210',
    studentEmail: 'aarav.sharma@example.com',
    amount: 6500,
    currencyCode: 'INR',
    amountUnit: 'major',
    mode: 'upi',
    txnId: 'UPI948201849102',
    receivedBy: 'Rohan Sharma',
    status: 'valid',
    branch: 'Downtown Central',
  };

  it('renders Direct PDF Download, Email Receipt, and WhatsApp share buttons', () => {
    render(
      <AdminFinancePaymentInvoiceModal
        payment={mockPayment}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Download PDF/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Email Receipt/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Share WhatsApp/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Print Tax Invoice/i })).toBeTruthy();
  });

  it('triggers WhatsApp with student phone prefilled when clicked', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(
      <AdminFinancePaymentInvoiceModal
        payment={mockPayment}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    const waBtn = screen.getByRole('button', { name: /Share WhatsApp/i });
    fireEvent.click(waBtn);

    expect(openSpy).toHaveBeenCalled();
    const calledUrl = openSpy.mock.calls[0][0];
    expect(calledUrl).toContain('https://wa.me/919876543210');

    openSpy.mockRestore();
  });
});

describe('AdminFinancePaymentReceiptModal Controls', () => {
  const mockPayment: AdminFinancePayment = {
    id: 'pay-001',
    receiptNumber: 'REC-2026-1042',
    date: '2026-04-14',
    studentName: 'Aarav Sharma',
    smartId: 'SL-DT-1001',
    studentPhone: '9876543210',
    amount: 6500,
    currencyCode: 'INR',
    amountUnit: 'major',
    mode: 'upi',
    receivedBy: 'Rohan Sharma',
    status: 'valid',
  };

  it('renders Download PDF, Email Receipt, and WhatsApp buttons', () => {
    render(
      <AdminFinancePaymentReceiptModal
        payment={mockPayment}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Download PDF/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Email Receipt/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Print Receipt \(80mm\)/i })).toBeTruthy();
  });

  it('converts minor-unit invoice amounts accurately and blocks email dispatch when studentEmail is absent', async () => {
    const { toast } = await import('sonner');
    const minorPayment: AdminFinancePayment = {
      ...mockPayment,
      amount: 150000,
      amountUnit: 'minor',
      studentEmail: '',
    };
    const calcs = calculateInvoiceAmounts(minorPayment);
    expect(calcs.totalAmount).toBe(1500);

    render(<AdminFinancePaymentInvoiceModal payment={minorPayment} isOpen={true} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Email Receipt/i }));
    expect(toast.error).toHaveBeenCalledWith('EMAIL_MISSING', expect.objectContaining({ id: 'admin-finance-payments-email-missing' }));

    expect(matchesAdminFinancePaymentDateRange('2026-04-11', 'custom', '2026-04-11', '2026-04-11')).toBe(true);
    expect(matchesAdminFinancePaymentDateRange('2026-04-10', 'custom', '2026-04-11', '2026-04-11')).toBe(false);
  });
});
