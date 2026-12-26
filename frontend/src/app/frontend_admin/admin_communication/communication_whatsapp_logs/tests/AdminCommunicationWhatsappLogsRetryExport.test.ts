import {
  fetchAdminWhatsappLogs,
  retryAdminWhatsappLog,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.api';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import {
  escapeWhatsappCsvCell,
  escapeWhatsappExcelCell,
  exportWhatsappLogsToCsv,
  exportWhatsappLogsToExcel,
  formatLocalWhatsappExportDate,
  maskWhatsappPhone,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/adminCommunicationWhatsappLogsExports';
import {
  filterAdminCommunicationWhatsappLogs,
  parseWhatsappLogDispatchModeFilter,
  parseWhatsappLogStatusFilter,
  parseWhatsappLogTypeFilter,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/AdminCommunicationWhatsappLogsFilterUtils';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({ apiFetchMock: vi.fn() }));

vi.mock('@/lib/api', () => ({
  apiFetch: apiFetchMock,
  createIdempotencyKey: () => 'idem-wa-logs-test-key',
}));

const sampleLogs: AdminCommunicationWhatsappLog[] = [
  {
    id: '12345678-abcd',
    dateTime: '2026-04-18 10:30',
    student: '=cmd|"/C calc"!A0',
    phone: '+919876543210',
    type: 'fee_reminder',
    dispatchMode: 'auto_api_single',
    status: 'Failed',
    error: 'Not registered <script>alert(1)</script>',
    message: 'Fee reminder for April',
    branch: 'Downtown',
  },
  {
    id: '87654321-dcba',
    dateTime: '2026-04-19 11:00',
    student: 'Sneha Rao',
    phone: '9876543211',
    type: 'receipt',
    dispatchMode: 'manual_free_web',
    status: 'Delivered',
    error: '',
    message: 'Payment received receipt',
    branch: 'North',
  },
];

function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') return blob.text();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsText(blob);
  });
}

describe('Admin Communication WhatsApp Logs Retry, Filter & Export', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('neutralizes formula injection prefixes including pipe (|) in CSV and Excel cells', () => {
    expect(escapeWhatsappCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeWhatsappCsvCell('+cmd')).toBe('"\'+cmd"');
    expect(escapeWhatsappCsvCell('|DDE')).toBe('"\'|DDE"');
    expect(escapeWhatsappCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeWhatsappCsvCell(-42)).toBe('"-42"');

    expect(escapeWhatsappExcelCell('=1+1<script>')).toBe('&#39;=1+1&lt;script&gt;');
    expect(escapeWhatsappExcelCell('|calc&run')).toBe('&#39;|calc&amp;run');
    expect(escapeWhatsappExcelCell('normal')).toBe('normal');
  });

  it('formats local export dates consistently as YYYY-MM-DD', () => {
    expect(formatLocalWhatsappExportDate(new Date(2026, 3, 5))).toBe('2026-04-05');
  });

  it('masks raw and already-masked phone numbers consistently without dropping last 4 digits', () => {
    expect(maskWhatsappPhone('+919876543210')).toBe('***3210');
    expect(maskWhatsappPhone('***3210')).toBe('***3210');
    expect(maskWhatsappPhone('123')).toBe('****');
    expect(maskWhatsappPhone('')).toBe('—');
    expect(maskWhatsappPhone('—')).toBe('—');
  });

  it('exports CSV via real exportWhatsappLogsToCsv with BOM, masked phone, and neutralized formulas', async () => {
    const capturedBlobs: Blob[] = [];
    const clickSpy = vi.fn();
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      capturedBlobs.push(blob as Blob);
      return 'blob:wa-csv-test';
    });
    URL.revokeObjectURL = vi.fn();
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreateElement(tag);
      if (tag === 'a') el.click = clickSpy;
      return el;
    });

    try {
      exportWhatsappLogsToCsv(sampleLogs);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(capturedBlobs).toHaveLength(1);
      const csvText = await readBlobText(capturedBlobs[0]!);
      expect(csvText).toContain('Dispatch ID');
      expect(csvText).toContain('WA-12345678');
      expect(csvText).toContain('***3210');
      expect(csvText).not.toContain('9876543210');
      expect(csvText).toContain('"\'=cmd|""/C calc""!A0"');
      expect(csvText).toContain('Server API (1x Auto)');
      expect(csvText).toContain('WhatsApp Web (Free)');
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });

  it('exports Excel HTML via real exportWhatsappLogsToExcel with escaped script tags and mso-number-format', async () => {
    const capturedBlobs: Blob[] = [];
    const clickSpy = vi.fn();
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      capturedBlobs.push(blob as Blob);
      return 'blob:wa-xls-test';
    });
    URL.revokeObjectURL = vi.fn();
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreateElement(tag);
      if (tag === 'a') el.click = clickSpy;
      return el;
    });

    try {
      exportWhatsappLogsToExcel(sampleLogs);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(capturedBlobs).toHaveLength(1);
      const xlsText = await readBlobText(capturedBlobs[0]!);
      expect(xlsText).toContain('#WA-12345678');
      expect(xlsText).toContain("mso-number-format:'\\@';");
      expect(xlsText).toContain('***3210');
      expect(xlsText).not.toContain('<script>alert(1)</script>');
      expect(xlsText).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });

  it('parses and filters logs accurately using real filter utilities', () => {
    expect(parseWhatsappLogTypeFilter('receipt')).toBe('receipt');
    expect(parseWhatsappLogTypeFilter('invalid')).toBe('All');
    expect(parseWhatsappLogStatusFilter('Failed')).toBe('Failed');
    expect(parseWhatsappLogStatusFilter('Unknown')).toBe('All');
    expect(parseWhatsappLogDispatchModeFilter('auto_api_single')).toBe('auto_api_single');
    expect(parseWhatsappLogDispatchModeFilter('other')).toBe('All');

    const byStatus = filterAdminCommunicationWhatsappLogs(sampleLogs, {
      type: 'All',
      status: 'Delivered',
      dispatchMode: 'All',
      search: '',
      dateFrom: '',
      dateTo: '',
    });
    expect(byStatus).toHaveLength(1);
    expect(byStatus[0]?.student).toBe('Sneha Rao');

    const invertedRange = filterAdminCommunicationWhatsappLogs(sampleLogs, {
      type: 'All',
      status: 'All',
      dispatchMode: 'All',
      search: '',
      dateFrom: '2026-05-01',
      dateTo: '2026-04-01',
    });
    expect(invertedRange).toHaveLength(0);
  });

  it('maps backend recipientPhone/messageContent/QUEUED and forwards all query filters + disabled retry contract', async () => {
    apiFetchMock.mockReset();
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-wa-1',
      data: [
        {
          id: 'wa-1',
          branchId: 'br-1',
          branchName: 'Karol Bagh Central',
          studentName: 'Amit Verma',
          recipientPhone: '+919876543210',
          status: 'QUEUED',
          messageType: 'fee_reminder',
          dispatchMode: 'auto_api_single',
          messageContent: 'Fee reminder due today',
          errorMessage: null,
          createdAt: '2026-06-01T10:30:00.000Z',
        },
      ],
    });

    const rows = await fetchAdminWhatsappLogs({
      branchId: 'br-1',
      status: 'Pending',
      messageType: 'fee_reminder',
      dispatchMode: 'auto_api_single',
      dateFrom: '2026-06-01',
      dateTo: '2026-06-30',
      search: 'amit',
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: 'wa-1',
      branchId: 'br-1',
      branch: 'Karol Bagh Central',
      student: 'Amit Verma',
      phone: '+919876543210',
      status: 'Pending',
      type: 'fee_reminder',
      dispatchMode: 'auto_api_single',
      message: 'Fee reminder due today',
    });
    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/v1/admin/communication/whatsapp/logs?branchId=br-1&status=QUEUED&messageType=fee_reminder&dispatchMode=auto_api_single&dateFrom=2026-06-01&dateTo=2026-06-30&search=amit&page=1&limit=100',
      { method: 'GET' },
    );

    await expect(retryAdminWhatsappLog('wa-1')).rejects.toThrow(/FAILED -> SENT retry is disabled/i);
    expect(apiFetchMock).toHaveBeenCalledTimes(1);
  });
});
