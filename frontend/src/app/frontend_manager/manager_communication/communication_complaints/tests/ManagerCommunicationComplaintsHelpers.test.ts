import { MANAGER_COMMUNICATION_COMPLAINTS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import {
  ComplaintsRequestError,
  resolveComplaintsErrorKey,
  resolveComplaintsErrorMessage,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsErrorHelpers';
import {
  escapeComplaintCsvCell,
  escapeComplaintHtmlCell,
  formatComplaintLocalIsoDate,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsExport';
import {
  buildSafeComplaintWhatsAppUrl,
  computeComplaintStats,
  filterComplaintsList,
  formatComplaintCalendarDate,
  maskComplaintPhone,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { describe, expect, it } from 'vitest';

describe('manager communication complaints helpers & security', () => {
  it('masks member phone numbers cleanly', () => {
    expect(maskComplaintPhone('9876543210')).toBe('••••••3210');
    expect(maskComplaintPhone('12')).toBe('••••');
    expect(maskComplaintPhone(null)).toBe('');
  });

  it('builds safe WhatsApp URLs and returns null when phone is missing or invalid', () => {
    expect(buildSafeComplaintWhatsAppUrl(null, 'Hello')).toBeNull();
    expect(buildSafeComplaintWhatsAppUrl('12345', 'Hello')).toBeNull();
    expect(buildSafeComplaintWhatsAppUrl('09876543210', 'Hi & Bye')).toBe(
      'https://wa.me/9876543210?text=Hi%20%26%20Bye',
    );
    expect(buildSafeComplaintWhatsAppUrl('09876543210', 'Hi & Bye', '91')).toBe(
      'https://wa.me/919876543210?text=Hi%20%26%20Bye',
    );
    expect(buildSafeComplaintWhatsAppUrl('+44 7911 123456', 'Hi')).toBe(
      'https://wa.me/447911123456?text=Hi',
    );
    expect(buildSafeComplaintWhatsAppUrl('1234567890123456', 'Too long')).toBeNull();
  });

  it('neutralizes CSV formula injection and escapes Excel HTML XSS payloads', () => {
    expect(escapeComplaintCsvCell('=cmd|"/C calc"!A0')).toBe(`"'=cmd|""/C calc""!A0"`);
    expect(escapeComplaintCsvCell('+1+2')).toBe(`"'+1+2"`);
    expect(escapeComplaintHtmlCell('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;',
    );
    expect(escapeComplaintHtmlCell('=HYPERLINK("http://evil")')).toBe(
      '&#39;=HYPERLINK(&quot;http://evil&quot;)',
    );
  });

  it('aligns subject max width with backend DTO and PG varchar(160) and formats local ISO dates', () => {
    expect(MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.SUBJECT_MAX).toBe(160);
    expect(formatComplaintLocalIsoDate(new Date(2026, 11, 21, 0, 5, 0))).toBe('2026-12-21');
    expect(formatComplaintLocalIsoDate(new Date(2026, 0, 9, 23, 55, 0))).toBe('2026-01-09');
  });

  it('maps HTTP status codes and domain/idempotency errorCodes to localized error keys without leaking raw text', () => {
    expect(resolveComplaintsErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveComplaintsErrorKey(403)).toBe('FORBIDDEN');
    expect(resolveComplaintsErrorKey(404)).toBe('NOT_FOUND');
    expect(resolveComplaintsErrorKey(409)).toBe('CONFLICT');
    expect(resolveComplaintsErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveComplaintsErrorKey(500)).toBe('SERVER_ERROR');
    expect(resolveComplaintsErrorKey(503)).toBe('SERVER_ERROR');
    expect(resolveComplaintsErrorKey(undefined, 'LOAD_FAILED', 'COMMUNICATION.COMPLAINT.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveComplaintsErrorKey(undefined, 'LOAD_FAILED', 'COMMUNICATION.COMPLAINT.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveComplaintsErrorKey(undefined, 'LOAD_FAILED', 'COMMUNICATION.COMPLAINT.CONFLICT')).toBe('CONFLICT');
    expect(resolveComplaintsErrorKey(undefined, 'LOAD_FAILED', 'COMMUNICATION.COMPLAINT.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveComplaintsErrorKey(undefined, 'LOAD_FAILED', 'COMMUNICATION.COMPLAINT.TRANSACTION_FAILED')).toBe('SERVER_ERROR');
    expect(resolveComplaintsErrorKey(undefined, 'CREATE_FAILED', 'IDEMPOTENCY.KEY_CONFLICT')).toBe('CONFLICT');
    expect(resolveComplaintsErrorKey(undefined, 'CREATE_FAILED', 'IDEMPOTENCY.REQUEST_IN_PROGRESS')).toBe('CONFLICT');
    expect(resolveComplaintsErrorKey(400, 'CREATE_FAILED', 'COMMUNICATION.COMPLAINT.VALIDATION_FAILED')).toBe('CREATE_FAILED');
    expect(resolveComplaintsErrorKey(400, 'CREATE_FAILED')).toBe('CREATE_FAILED');
    const tErrors = (k: string) => `ERR:${k}`;
    expect(
      resolveComplaintsErrorMessage(
        new ComplaintsRequestError(403, 'COMMUNICATION.COMPLAINT.FORBIDDEN', 'HQ-escalated complaints can only be transitioned by an org admin.'),
        tErrors,
        'UPDATE_FAILED',
      ),
    ).toBe('HQ-escalated complaints can only be transitioned by an org admin.');
    expect(
      resolveComplaintsErrorMessage(
        new ComplaintsRequestError(409, 'COMMUNICATION.COMPLAINT.CONFLICT', 'Complaint is already resolved; reopen it before modifying resolution.'),
        tErrors,
        'UPDATE_FAILED',
      ),
    ).toBe('Complaint is already resolved; reopen it before modifying resolution.');
    expect(
      resolveComplaintsErrorMessage(
        new ComplaintsRequestError(500, 'COMMUNICATION.COMPLAINT.TRANSACTION_FAILED', 'SELECT * FROM admin_complaints'),
        tErrors,
        'LOAD_FAILED',
      ),
    ).toBe('ERR:SERVER_ERROR');
  });

  it('computes stats, filters rows, and formats calendar dates safely', () => {
    const rows = [
      {
        id: '1',
        title: 'AC cooling issue',
        student: 'Aarav',
        description: 'Hall A warm',
        status: 'Open' as const,
        date: '2026-04-12',
        resolvedBy: null,
        resolvedDate: null,
        resolvedNote: null,
      },
      {
        id: '2',
        title: 'WiFi drop',
        student: 'Priya',
        description: 'Router down',
        status: 'Resolved' as const,
        date: '2026-04-10',
        resolvedBy: 'Manager',
        resolvedDate: '2026-04-11',
        resolvedNote: 'Restarted',
      },
    ];
    expect(computeComplaintStats(rows)).toEqual({
      total: 2,
      openCount: 1,
      inProgressCount: 0,
      resolvedCount: 1,
      resolutionRate: 50,
    });
    expect(filterComplaintsList(rows, 'Open', 'AC', 'aarav')).toHaveLength(1);
    expect(filterComplaintsList([{ ...rows[0], category: 'Noise' }], 'Open', 'AC', '')).toHaveLength(0);
    expect(filterComplaintsList([{ ...rows[0], category: 'AC' }], 'Open', 'AC', '')).toHaveLength(1);
    expect(filterComplaintsList(rows, 'All', 'all', 'priya')).toHaveLength(1);
    expect(formatComplaintCalendarDate('2026-04-12', 'en')).toContain('2026');
    expect(formatComplaintCalendarDate('not-a-date', 'en')).toBe('not-a-date');
  });
});
