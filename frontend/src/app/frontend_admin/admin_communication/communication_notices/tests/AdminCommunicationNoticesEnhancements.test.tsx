import * as urlConfig from '@/app/frontend_admin/admin_communication/communication_notices/config/admin_communication_notices.url_config';
import {
  ADMIN_COMMUNICATION_QUERY_KEYS,
  buildCommunicationNoticesScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices.query_keys';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notices/locales/admin_communication_notices_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_notices/locales/admin_communication_notices_hi.json';
import { ADMIN_COMMUNICATION_NOTICES_HTTP_STATUS } from '@/app/frontend_admin/admin_communication/communication_notices/constants/admin_communication_notices.constants';
import {
  formatLocalNoticeDateIso,
  getAdminCommunicationNoticeStatus,
} from '@/app/frontend_admin/admin_communication/communication_notices/utils/AdminCommunicationNoticesDateUtils';
import { resolveAdminCommunicationNoticesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notices/utils/resolveAdminCommunicationNoticesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { StatusCodes } from 'http-status-codes';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminCommunicationNoticesKpiGrid } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesKpiGrid';
import { AdminCommunicationNoticesEmergencyBanner } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesEmergencyBanner';
import { AdminCommunicationNoticesConfirmDialogs } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesConfirmDialogs';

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

describe('Admin Communication Notices Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_COMMUNICATION_NOTICES_API',
      'ADMIN_COMMUNICATION_NOTICES_ROUTES',
    ]);
    expect(urlConfig.ADMIN_COMMUNICATION_NOTICES_ROUTES.ROOT).toBe(
      '/admin/admin_communication/communication_notices',
    );
    expect(urlConfig.ADMIN_COMMUNICATION_NOTICES_API.BROADCAST('n/1')).toBe(
      '/api/v1/admin/communication/notices/n%2F1/broadcast',
    );
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic notices failure',
    };
    expect(
      resolveAdminCommunicationNoticesErrorMessage(
        new ApiResponseError('Prisma error: relation notices missing', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminCommunicationNoticesErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminCommunicationNoticesErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminCommunicationNoticesErrorMessage(
        new ApiResponseError('Notice validTill date cannot be in the past.', { statusCode: 400 }),
        dict,
      ),
    ).toBe('Notice validTill date cannot be in the past.');
    expect(resolveAdminCommunicationNoticesErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildCommunicationNoticesScopeKey(scopeA)).not.toBe(
      buildCommunicationNoticesScopeKey(scopeB),
    );
    expect(buildCommunicationNoticesScopeKey(scopeA)).not.toBe(
      buildCommunicationNoticesScopeKey(scopeC),
    );
    expect(ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'notices' }, scopeA)).not.toEqual(
      ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'notices' }, scopeB),
    );
    expect(ADMIN_COMMUNICATION_QUERY_KEYS.scoped(scopeA)).not.toEqual(
      ADMIN_COMMUNICATION_QUERY_KEYS.scoped(scopeC),
    );
  });

  it('encodes dynamic UPDATE and DELETE notice IDs safely', () => {
    expect(urlConfig.ADMIN_COMMUNICATION_NOTICES_API.UPDATE('id with space')).toBe(
      '/api/v1/admin/communication/notices/id%20with%20space',
    );
    expect(urlConfig.ADMIN_COMMUNICATION_NOTICES_API.DELETE('id?x=1')).toBe(
      '/api/v1/admin/communication/notices/id%3Fx%3D1',
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['NOTICE_ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['NOTICE_ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['NOTICE_ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['NOTICE_ERROR_TIMEOUT']).toBeTruthy();
  });

  it('uses StatusCodes and computes Active/Expired status using local calendar date', () => {
    expect(ADMIN_COMMUNICATION_NOTICES_HTTP_STATUS.OK).toBe(StatusCodes.OK);
    expect(ADMIN_COMMUNICATION_NOTICES_HTTP_STATUS.CREATED).toBe(StatusCodes.CREATED);
    const todayLocal = formatLocalNoticeDateIso(new Date());
    expect(getAdminCommunicationNoticeStatus(todayLocal)).toBe('Active');
    expect(getAdminCommunicationNoticeStatus('2000-01-01')).toBe('Expired');
  });

  it('suppresses raw 5xx messages and renders localized KpiGrid, EmergencyBanner, and ConfirmDialogs in HI', () => {
    const dict = { network: 'Net', timeout: 'Timeout', generic: 'Safe notice error' };
    expect(
      resolveAdminCommunicationNoticesErrorMessage(new ApiResponseError('Unexpected driver quirk', { statusCode: 500 }), dict),
    ).toBe(dict.generic);

    const notice = {
      id: 'n-1', title: 'Holiday', message: 'Closed', validTill: '2099-12-31',
      postedBy: 'Admin', postedDate: '2026-12-26', status: 'Active' as const,
    };
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <AdminCommunicationNoticesKpiGrid totalCount={5} activeCount={3} expiredCount={2} targetScopeLabel="सभी शाखाएं" />
        <AdminCommunicationNoticesEmergencyBanner title="Alert" message="Rain" isMutating={false} onRebroadcast={vi.fn()} />
        <AdminCommunicationNoticesConfirmDialogs deleteItem={notice} broadcastItem={null} onCloseDelete={vi.fn()} onConfirmDelete={vi.fn()} onCloseBroadcast={vi.fn()} onConfirmBroadcast={vi.fn()} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('कुल सूचनाएँ')).toBeInTheDocument();
    expect(screen.getByText('नेटवर्क-व्यापी आपातकालीन अलर्ट सक्रिय')).toBeInTheDocument();
    expect(screen.getByText('सूचना हटाएँ')).toBeInTheDocument();
  });
});
