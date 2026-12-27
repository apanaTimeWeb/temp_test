import {
  ADMIN_SEATS_MATRIX_API,
  ADMIN_SEATS_MATRIX_ROUTES,
} from '@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config';
import * as UrlConfig from '@/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config';
import {
  ADMIN_SEAT_MATRIX_QUERY_KEYS,
  buildSeatMatrixScopeKey,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import enMessages from '@/app/frontend_admin/admin_seats/seats_matrix/locales/admin_seats_matrix_en.json';
import hiMessages from '@/app/frontend_admin/admin_seats/seats_matrix/locales/admin_seats_matrix_hi.json';
import {
  AdminSeatsMatrixFloorPlanView,
  computeSeatShiftOccupancy,
} from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixFloorPlanView';
import {
  escapeSeatMatrixExcelCell,
  exportSeatMatrixCsvFile,
  exportSeatMatrixExcelFile,
} from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixSpreadsheet';
import * as ExportUtils from '@/app/frontend_admin/admin_seats/seats_matrix/utils/AdminSeatsMatrixExportUtils';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => {
    const fn = (key: string) => key;
    fn.has = () => false;
    return fn;
  },
}));

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

describe('admin_seats_matrix audit enhancements', () => {
  it('enforces strict Rule 11 url_config exports (only _ROUTES and _API)', () => {
    expect(Object.keys(UrlConfig).sort()).toEqual([
      'ADMIN_SEATS_MATRIX_API',
      'ADMIN_SEATS_MATRIX_ROUTES',
    ]);
    expect(ADMIN_SEATS_MATRIX_ROUTES.ROOT).toBe('/admin/admin_seats/seats_matrix');
    expect(Object.keys(ADMIN_SEATS_MATRIX_API).sort()).toEqual([
      'BULK_DELETE',
      'LIST',
      'OPTIONS',
      'SEATS',
      'SEAT_ALLOCATE',
      'SEAT_SHIFT',
      'SEAT_STATUS',
      'SEAT_VACATE',
    ]);
    expect(ADMIN_SEATS_MATRIX_API.SEAT_ALLOCATE('a/b')).toBe(
      '/api/v1/admin/seats_shifts_lockers/seat-matrix/a%2Fb/allocate',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection', () => {
    expect(escapeSeatMatrixExcelCell('<script>"x" & \'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeSeatMatrixExcelCell('=CMD|calc')).toBe('&#39;=CMD|calc');
    expect(escapeSeatMatrixExcelCell('+1+1')).toBe('&#39;+1+1');
    expect(escapeSeatMatrixExcelCell('-2')).toBe('&#39;-2');
    expect(escapeSeatMatrixExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
  });

  it('masks raw internal error details and maps network/timeout safely', () => {
    const dict = {
      network: 'Network down',
      timeout: 'Timed out',
      generic: 'Safe fallback',
    };
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error at line 1'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('MATRIX_DB_ERROR'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('relation "admin_seats" does not exist'),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Validation failed', {
          validationErrors: [{ field: 'seatCode', message: 'ADMIN.SEAT_MATRIX.INVALID' }],
        }),
        dict,
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe('Timed out');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('failed', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe('Network down');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Seat is already occupied.'),
        dict,
      ),
    ).toBe('Seat is already occupied.');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.LIMIT.EXCEEDED' }),
        { quotaExceeded: 'Member limit reached' },
      ),
    ).toBe('Member limit reached');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.SUSPENDED' }),
        { subscriptionSuspended: 'Suspended' },
      ),
    ).toBe('Suspended');
    expect(
      resolveAdminSeatsMatrixErrorMessage(
        new ApiResponseError('Access denied', { statusCode: 403, errorCode: 'QUOTA.SUBSCRIPTION.EXPIRED' }),
        { subscriptionExpired: 'Expired' },
      ),
    ).toBe('Expired');
  });

  it('isolates query keys and scope keys across library, branch, user, and role', () => {
    const keyA = ADMIN_SEAT_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
      { resource: 'seat-matrix' },
    );
    const keyB = ADMIN_SEAT_MATRIX_QUERY_KEYS.list(
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' },
      { resource: 'seat-matrix' },
    );
    expect(keyA).not.toEqual(keyB);
    expect(buildSeatMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' })).not.toBe(
      buildSeatMatrixScopeKey({ libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1', role: 'admin' }),
    );
  });

  it('maintains EN/HI locale parity including new route/error keys', () => {
    const enKeys = Object.keys(enMessages.ADMIN_SEAT_MATRIX).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_SEAT_MATRIX).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const required of [
      'notFoundTitle',
      'notFoundDescription',
      'notFoundBackToMatrix',
      'errorNetwork',
      'errorTimeout',
      'errorGeneric',
    ]) {
      expect(enKeys).toContain(required);
    }
  });

  it('renders real shift badge without fake M/A/E/N LEDs, shows Zone column, and supports row click', () => {
    expect(
      computeSeatShiftOccupancy({ id: '01', status: 'occupied', student: 'Riya' }),
    ).toEqual({ morning: false, afternoon: false, evening: false, night: false });
    expect(
      computeSeatShiftOccupancy({ id: '02', status: 'occupied', student: 'Riya', shift: 'Evening' }),
    ).toEqual({ morning: false, afternoon: false, evening: true, night: false });
    expect(
      computeSeatShiftOccupancy({ id: '03', status: 'occupied', student: 'Riya', shift: 'Custom Flex' }),
    ).toEqual({ morning: false, afternoon: false, evening: false, night: false });

    const onSelectSeat = vi.fn();
    const seats = [
      { id: '01', uuid: 'u-1', status: 'occupied' as const, zoneLabel: 'Quiet Zone A', student: 'Riya', shift: 'Evening', branchName: 'Lahartara Branch' },
    ];
    const { rerender } = render(
      <AdminSeatsMatrixFloorPlanView
        viewMode="grid"
        isPending={false}
        visible={seats}
        activeBranchFilter="All Branches"
        onSelectSeat={onSelectSeat}
      />,
    );
    expect(screen.getByText('Evening')).toBeTruthy();
    expect(screen.queryByText(/4 Shift LEDs/i)).toBeNull();
    expect(screen.queryByText(/M\/A\/E\/N/i)).toBeNull();

    rerender(
      <AdminSeatsMatrixFloorPlanView
        viewMode="table"
        isPending={false}
        visible={seats}
        activeBranchFilter="All Branches"
        onSelectSeat={onSelectSeat}
      />,
    );
    expect(screen.getAllByText('ZONE').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Quiet Zone A').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText('Quiet Zone A')[0]);
    expect(onSelectSeat).toHaveBeenCalledWith(seats[0]);
  });

  it('uses neutral seat-matrix- filenames without Smart Library branding', () => {
    const csvSpy = vi.spyOn(ExportUtils, 'downloadAdminSeatMatrixCsv').mockImplementation(() => undefined);
    const sample = [{ id: '01', status: 'free' as const, branchName: 'Main' }];
    exportSeatMatrixCsvFile(sample, 'Lahartara Branch', '2026-12-27');
    expect(csvSpy).toHaveBeenCalledWith(
      'seat-matrix-Lahartara_Branch-2026-12-27.csv',
      expect.any(String),
    );
    csvSpy.mockRestore();

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    let capturedDownload = '';
    const origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function clickMock(this: HTMLAnchorElement) {
      capturedDownload = this.download;
    };
    try {
      exportSeatMatrixExcelFile(sample, 'Lahartara Branch', '2026-12-27');
      expect(capturedDownload).toBe('seat-matrix-Lahartara_Branch-2026-12-27.xls');
    } finally {
      HTMLAnchorElement.prototype.click = origClick;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
