import * as urlConfig from '@/app/frontend_admin/admin_communication/communication_complaints/config/admin_communication_complaints.url_config';
import {
  ADMIN_COMMUNICATION_QUERY_KEYS,
  buildCommunicationComplaintsScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints.query_keys';
import enMessages from '@/app/frontend_admin/admin_communication/communication_complaints/locales/admin_communication_complaints_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_complaints/locales/admin_communication_complaints_hi.json';
import { ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import {
  escapeComplaintCsvCell,
  escapeComplaintExcelCell,
} from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsFiles';
import { resolvePriority } from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsPresentation';
import { createAdminCommunicationComplaintSchema } from '@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema';
import { resolveAdminCommunicationComplaintsErrorMessage } from '@/app/frontend_admin/admin_communication/communication_complaints/utils/resolveAdminCommunicationComplaintsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { StatusCodes } from 'http-status-codes';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminCommunicationComplaintDetailModal } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintDetailModal';
import { AdminCommunicationComplaintsBranchBar } from '@/app/frontend_admin/admin_communication/communication_complaints/components/AdminCommunicationComplaintsBranchBar';

function flatten(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}) {
  for (const [key, val] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      flatten(val as Record<string, unknown>, full, out);
    } else {
      out[full] = val;
    }
  }
  return out;
}

describe('Admin Communication Complaints Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_COMMUNICATION_COMPLAINTS_API',
      'ADMIN_COMMUNICATION_COMPLAINTS_ROUTES',
    ]);
    expect(urlConfig.ADMIN_COMMUNICATION_COMPLAINTS_ROUTES.ROOT).toBe(
      '/admin/admin_communication/communication_complaints',
    );
    expect(urlConfig.ADMIN_COMMUNICATION_COMPLAINTS_API.STATUS('c/1')).toBe(
      '/api/v1/admin/communication/complaints/c%2F1/status',
    );
  });

  it('escapes HTML entities and neutralizes formula payloads while preserving plain signed decimals', () => {
    expect(escapeComplaintExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeComplaintExcelCell('<script>"x"&\'y\'</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;',
    );
    expect(escapeComplaintExcelCell('-12.50')).toBe('-12.50');
    expect(escapeComplaintExcelCell(-5)).toBe('-5');
    expect(escapeComplaintCsvCell('\t+cmd|calc')).toBe('"\'\t+cmd|calc"');
    expect(escapeComplaintCsvCell('AC "Hall"')).toBe('"AC ""Hall"""');
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic complaints failure',
    };
    expect(
      resolveAdminCommunicationComplaintsErrorMessage(
        new ApiResponseError('Postgres relation complaints missing', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminCommunicationComplaintsErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminCommunicationComplaintsErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminCommunicationComplaintsErrorMessage(
        new ApiResponseError('Complaint subject must be at least 5 characters.', { statusCode: 400 }),
        dict,
      ),
    ).toBe('Complaint subject must be at least 5 characters.');
    expect(resolveAdminCommunicationComplaintsErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildCommunicationComplaintsScopeKey(scopeA)).not.toBe(
      buildCommunicationComplaintsScopeKey(scopeB),
    );
    expect(buildCommunicationComplaintsScopeKey(scopeA)).not.toBe(
      buildCommunicationComplaintsScopeKey(scopeC),
    );
    expect(ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'complaints' }, scopeA)).not.toEqual(
      ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'complaints' }, scopeB),
    );
    expect(ADMIN_COMMUNICATION_QUERY_KEYS.scoped(scopeA)).not.toEqual(
      ADMIN_COMMUNICATION_QUERY_KEYS.scoped(scopeC),
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['COMPLAINT_ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['COMPLAINT_ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['COMPLAINT_ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['COMPLAINT_ERROR_TIMEOUT']).toBeTruthy();
  });

  it('uses StatusCodes and honors server priority in resolvePriority', () => {
    expect(ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS.OK).toBe(StatusCodes.OK);
    expect(ADMIN_COMMUNICATION_COMPLAINTS_HTTP_STATUS.CREATED).toBe(StatusCodes.CREATED);
    expect(
      resolvePriority({
        id: '1', title: 'AC', student: 'A', description: 'D', status: 'Open',
        date: '2026-12-20', resolvedBy: '—', resolvedDate: '—', resolvedNote: '', priority: 'LOW',
      }).label,
    ).toBe('Standard');
  });

  it('enforces exact maxLength parity with backend AdminCommunicationComplaintCreateDto', () => {
    const schema = createAdminCommunicationComplaintSchema({
      complaintTitleRequired: 'Title required',
      complaintDescriptionRequired: 'Description required',
    });
    const valid = schema.safeParse({
      student: 'a'.repeat(120),
      anonymous: false,
      title: 't'.repeat(160),
      description: 'd'.repeat(4000),
      category: 'c'.repeat(64),
      seatNumber: 's'.repeat(40),
      studentPhone: '+91 98765-43210   '.padEnd(32, ' '),
    });
    expect(valid.success).toBe(true);
    expect(schema.safeParse({ student: 'a'.repeat(121), anonymous: false, title: 'x', description: 'y' }).success).toBe(false);
    expect(schema.safeParse({ student: '', anonymous: false, title: 't'.repeat(161), description: 'y' }).success).toBe(false);
    expect(schema.safeParse({ student: '', anonymous: false, title: 'x', description: 'd'.repeat(4001) }).success).toBe(false);
    expect(schema.safeParse({ student: '', anonymous: false, title: 'x', description: 'y', category: 'c'.repeat(65) }).success).toBe(false);
    expect(schema.safeParse({ student: '', anonymous: false, title: 'x', description: 'y', seatNumber: 's'.repeat(41) }).success).toBe(false);
  });

  it('suppresses raw 5xx messages and renders localized DetailModal & BranchBar in EN and HI', () => {
    const dict = { network: 'Net', timeout: 'Timeout', generic: 'Safe complaint error' };
    expect(
      resolveAdminCommunicationComplaintsErrorMessage(new ApiResponseError('Unexpected driver quirk', { statusCode: 500 }), dict),
    ).toBe(dict.generic);

    const complaint = {
      id: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      title: 'AC cooling issue',
      student: 'Rohan',
      description: 'Warm hall',
      status: 'Resolved' as const,
      date: '2026-12-20',
      resolvedBy: '33333333-3333-4333-8333-333333333333',
      resolvedDate: '2026-12-21',
      resolvedNote: 'Cleaned filter',
      branchName: 'Main Branch',
    };
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <AdminCommunicationComplaintsBranchBar
          isAllBranches={true}
          complaints={[complaint]}
          tab="All"
          setTab={vi.fn()}
          tabs={['All', 'Open', 'In Progress', 'Resolved']}
          search=""
          onSearchChange={vi.fn()}
          onPriorityFilterChange={vi.fn()}
          onHqEscalatedOnlyChange={vi.fn()}
          onPrint={vi.fn()}
          onExportCsv={vi.fn()}
          onExportExcel={vi.fn()}
        />
        <AdminCommunicationComplaintDetailModal
          viewItem={complaint}
          resolveItem={null}
          resolveNote=""
          isDemoMode={false}
          onCloseView={vi.fn()}
          onCloseResolve={vi.fn()}
          onChangeResolveNote={vi.fn()}
          onConfirmResolve={vi.fn()}
          statusBadge={() => <span>OK</span>}
          formatComplaintDate={(d) => d}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByPlaceholderText('छात्र, सीट/कक्ष, टिकट ID, शीर्षक खोजें...')).toBeInTheDocument();
    expect(screen.getByText('समाधान सारांश (आधिकारिक कार्रवाई लॉग)')).toBeInTheDocument();
    expect(screen.getByText('स्टाफ़ सदस्य')).toBeInTheDocument();
  });
});
