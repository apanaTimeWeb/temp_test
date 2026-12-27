import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import {
  adminCommunicationWhatsappLogsQueryKeys,
  buildWhatsappLogsScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.query_keys';
import AdminCommunicationWhatsappLogsKpis from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsKpis';
import AdminCommunicationWhatsappLogsViewModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/components/AdminCommunicationWhatsappLogsViewModal';
import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.url_config';
import {
  ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/constants/admin_communication_whatsapp_logs.constants';
import waHi from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/locales/admin_communication_whatsapp_logs_hi.json';
import {
  escapeWhatsappCsvCell,
  escapeWhatsappExcelCell,
  formatLocalWhatsappExportDate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/adminCommunicationWhatsappLogsExports';
import { parseWhatsappLogStatusFilter } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/AdminCommunicationWhatsappLogsFilterUtils';
import { resolveAdminCommunicationWhatsappLogsErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/resolveAdminCommunicationWhatsappLogsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

afterEach(() => cleanup());

describe('communication_whatsapp_logs enhancements', () => {
  it('sanitizes unsafe internal/Prisma/SQL ApiResponseError messages', () => {
    const err = new ApiResponseError('PrismaClientKnownRequestError: SQL syntax stack trace', {
      statusCode: ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    expect(resolveAdminCommunicationWhatsappLogsErrorMessage(err, { generic: 'Safe fallback' })).toBe('Safe fallback');
  });

  it('maps timeout and network errors to localized messages', () => {
    const timeoutErr = new ApiResponseError('timeout', {
      statusCode: ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS.REQUEST_TIMEOUT,
    });
    const networkErr = new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' });
    expect(resolveAdminCommunicationWhatsappLogsErrorMessage(timeoutErr, { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminCommunicationWhatsappLogsErrorMessage(networkErr, { network: 'No internet' })).toBe('No internet');
  });

  it('neutralizes formula injection and escapes HTML in CSV and Excel cells', () => {
    expect(escapeWhatsappCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeWhatsappExcelCell('=1+1<script>&"\'')).toBe("&#39;=1+1&lt;script&gt;&amp;&quot;&#39;");
    expect(escapeWhatsappCsvCell(42)).toBe('"42"');
  });

  it('includes role, libraryId, branchId, and userId in query and scope keys', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };
    expect(buildWhatsappLogsScopeKey(scopeA)).not.toBe(buildWhatsappLogsScopeKey(scopeB));
    expect(adminCommunicationWhatsappLogsQueryKeys.all(scopeA)).not.toEqual(
      adminCommunicationWhatsappLogsQueryKeys.all(scopeB),
    );
  });

  it('formats local calendar export date without UTC day shift', () => {
    expect(formatLocalWhatsappExportDate(new Date(2026, 11, 20, 0, 15, 0))).toBe('2026-12-20');
  });

  it('exports stable skeleton keys and module-owned canonical root route', () => {
    expect(ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS.length).toBe(4);
    expect(ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS.length).toBe(5);
    expect(ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES.ROOT).toBe('/admin/admin_communication/communication_whatsapp_logs');
  });

  it('suppresses all 5xx and PG/TypeORM errors and supports READ status in filter + label map', () => {
    expect(
      resolveAdminCommunicationWhatsappLogsErrorMessage(
        new ApiResponseError('Opaque internal failure', { statusCode: 500 }),
        { generic: 'Safe fallback' },
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminCommunicationWhatsappLogsErrorMessage(
        new ApiResponseError('duplicate key value violates unique constraint', { statusCode: 400 }),
        { generic: 'Safe fallback' },
      ),
    ).toBe('Safe fallback');
    expect(parseWhatsappLogStatusFilter('Read')).toBe('Read');
    expect(ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL['Read']).toBe('WHATSAPP_STATUS_READ');
    expect(ADMIN_COMMUNICATION_WHATSAPP_LOG_STATUS_LABEL['Unknown']).toBe('WHATSAPP_STATUS_UNKNOWN');
  });

  it('renders HI localized KPIs (counting Read as delivered) and ViewModal READ status (not Queued)', () => {
    const readLog = {
      id: 'read-12345678',
      student: 'Kavita Rao',
      phone: '+919876543210',
      message: 'Welcome message',
      type: 'welcome' as const,
      status: 'Read' as const,
      dateTime: '2026-12-26 10:00',
      error: '',
      dispatchMode: 'auto_api_single' as const,
    };
    const deliveredLog = { ...readLog, id: 'del-12345678', status: 'Delivered' as const };
    render(
      <NextIntlClientProvider locale="hi" messages={waHi}>
        <AdminCommunicationWhatsappLogsKpis visibleLogs={[readLog, deliveredLog]} />
        <AdminCommunicationWhatsappLogsViewModal
          viewLog={readLog}
          onClose={vi.fn()}
          onCopy={vi.fn()}
          onRetry={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('कुल डिस्पैच')).toBeInTheDocument();
    expect(screen.getByTestId('admin_communication-whatsapp-logs-kpi-delivered')).toHaveTextContent('2');
    const modal = screen.getByTestId('admin_communication-whatsapp-view-modal');
    expect(within(modal).getAllByText('पठित').length).toBeGreaterThanOrEqual(2);
    expect(within(modal).queryByText(/Queued|कतारबद्ध/)).toBeNull();
  });

  it('uses unfiltered summary counts for KPIs when provided even if visibleLogs is filtered', () => {
    const failedOnly = [{
      id: 'fail-1',
      student: 'Amit',
      phone: '+919876543210',
      message: 'Failed msg',
      type: 'fee_reminder' as const,
      status: 'Failed' as const,
      dateTime: '2026-12-26 10:00',
      error: 'Timeout',
      dispatchMode: 'auto_api_single' as const,
    }];
    render(
      <NextIntlClientProvider locale="hi" messages={waHi}>
        <AdminCommunicationWhatsappLogsKpis
          visibleLogs={failedOnly}
          summary={{ total: 20, delivered: 12, inTransit: 5, failed: 3 }}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('admin_communication-whatsapp-logs-kpi-total')).toHaveTextContent('20');
    expect(screen.getByTestId('admin_communication-whatsapp-logs-kpi-delivered')).toHaveTextContent('12');
    expect(screen.getByTestId('admin_communication-whatsapp-logs-kpi-transit')).toHaveTextContent('5');
    expect(screen.getByTestId('admin_communication-whatsapp-logs-kpi-failed')).toHaveTextContent('3');
  });
});
