import { describe, expect, it } from 'vitest';
import {
  adminCommunicationWhatsappLogsQueryKeys,
  buildWhatsappLogsScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.query_keys';
import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.url_config';
import {
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_HTTP_STATUS,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_KPIS,
  ADMIN_COMMUNICATION_WHATSAPP_LOGS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/constants/admin_communication_whatsapp_logs.constants';
import {
  escapeWhatsappCsvCell,
  escapeWhatsappExcelCell,
  formatLocalWhatsappExportDate,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/adminCommunicationWhatsappLogsExports';
import { resolveAdminCommunicationWhatsappLogsErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/utils/resolveAdminCommunicationWhatsappLogsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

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
});
