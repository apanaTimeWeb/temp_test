import * as urlConfig from '@/app/frontend_admin/admin_communication/communication_notification_center/config/admin_communication_notification_center.url_config';
import {
  adminCommunicationNotificationCenterQueryKeys,
  buildNotificationCenterScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_notification_center/api/admin_communication_notification_center.query_keys';
import enMessages from '@/app/frontend_admin/admin_communication/communication_notification_center/locales/admin_communication_notification_center_en.json';
import hiMessages from '@/app/frontend_admin/admin_communication/communication_notification_center/locales/admin_communication_notification_center_hi.json';
import { isSafeAdminNotificationLink } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/AdminCommunicationNotificationCenterUtils';
import { resolveAdminCommunicationNotificationCenterErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notification_center/utils/resolveAdminCommunicationNotificationCenterErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it } from 'vitest';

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

describe('Admin Communication Notification Center Enhancements', () => {
  it('exposes only typed ROUTES and API constants in url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API',
      'ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES',
    ]);
    expect(urlConfig.ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES.ROOT).toBe(
      '/admin/admin_communication/communication_notification_center',
    );
    expect(urlConfig.ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.MARK_READ('n/1')).toBe(
      '/api/v1/admin/communication/notifications/n%2F1/read',
    );
  });

  it('sanitizes unsafe internal error messages while mapping timeout and network errors', () => {
    const dict = {
      network: 'Network error localized',
      timeout: 'Timeout error localized',
      generic: 'Generic notification failure',
    };
    expect(
      resolveAdminCommunicationNotificationCenterErrorMessage(
        new ApiResponseError('Prisma syntax error at notifications table', { statusCode: 500 }),
        dict,
      ),
    ).toBe(dict.generic);
    expect(
      resolveAdminCommunicationNotificationCenterErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 408, errorCode: 'TIMEOUT' }),
        dict,
      ),
    ).toBe(dict.timeout);
    expect(
      resolveAdminCommunicationNotificationCenterErrorMessage(
        new ApiResponseError('Connection reset', { errorCode: 'NETWORK_ERROR' }),
        dict,
      ),
    ).toBe(dict.network);
    expect(
      resolveAdminCommunicationNotificationCenterErrorMessage(
        new ApiResponseError('Notification already dismissed.', { statusCode: 404 }),
        dict,
      ),
    ).toBe('Notification already dismissed.');
    expect(resolveAdminCommunicationNotificationCenterErrorMessage(new Error('Failed to fetch'), dict)).toBe(
      dict.network,
    );
  });

  it('isolates query keys and scope keys across role, library, branch, and user', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'admin', libraryId: 'lib-1', branchId: 'br-2', userId: 'u-1' };
    const scopeC = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };

    expect(buildNotificationCenterScopeKey(scopeA)).not.toBe(
      buildNotificationCenterScopeKey(scopeB),
    );
    expect(buildNotificationCenterScopeKey(scopeA)).not.toBe(
      buildNotificationCenterScopeKey(scopeC),
    );
    expect(
      adminCommunicationNotificationCenterQueryKeys.list(scopeA, { category: 'All' }),
    ).not.toEqual(
      adminCommunicationNotificationCenterQueryKeys.list(scopeB, { category: 'All' }),
    );
    expect(adminCommunicationNotificationCenterQueryKeys.all(scopeA)).not.toEqual(
      adminCommunicationNotificationCenterQueryKeys.all(scopeC),
    );
  });

  it('encodes dynamic DISMISS notification IDs safely', () => {
    expect(urlConfig.ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.DISMISS('id with space')).toBe(
      '/api/v1/admin/communication/notifications/id%20with%20space',
    );
  });

  it('keeps EN and HI submodule locale keys in exact parity', () => {
    const enFlat = flatten(enMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    const hiFlat = flatten(hiMessages.ADMIN_COMMUNICATION as Record<string, unknown>);
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(hiFlat).sort());
    expect(enFlat['NOTIFICATION_ERROR_NETWORK']).toBeTruthy();
    expect(enFlat['NOTIFICATION_ERROR_TIMEOUT']).toBeTruthy();
    expect(hiFlat['NOTIFICATION_ERROR_NETWORK']).toBeTruthy();
    expect(hiFlat['NOTIFICATION_ERROR_TIMEOUT']).toBeTruthy();
  });

  it('guards notification action links strictly to safe internal /admin/ paths', () => {
    expect(isSafeAdminNotificationLink('/admin/admin_finance/finance_payments')).toBe(true);
    expect(isSafeAdminNotificationLink('/admin/admin_members/members_enquiries?view=enquiries')).toBe(true);
    expect(isSafeAdminNotificationLink('javascript:alert(1)')).toBe(false);
    expect(isSafeAdminNotificationLink('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeAdminNotificationLink('//evil.com/phish')).toBe(false);
    expect(isSafeAdminNotificationLink('/admin//evil.com')).toBe(false);
    expect(isSafeAdminNotificationLink('/admin/\\evil')).toBe(false);
    expect(isSafeAdminNotificationLink('/admin/foo\nbar')).toBe(false);
    expect(isSafeAdminNotificationLink('https://evil.com/phish')).toBe(false);
    expect(isSafeAdminNotificationLink('')).toBe(false);
    expect(isSafeAdminNotificationLink(null)).toBe(false);
  });
});
