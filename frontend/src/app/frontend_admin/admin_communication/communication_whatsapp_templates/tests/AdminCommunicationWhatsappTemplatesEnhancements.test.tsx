import { describe, expect, it } from 'vitest';
import {
  adminCommunicationWhatsappTemplatesQueryKeys,
  buildWhatsappTemplatesScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import {
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.url_config';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

describe('communication_whatsapp_templates enhancements', () => {
  it('sanitizes unsafe internal/Prisma/SQL ApiResponseError messages', () => {
    const err = new ApiResponseError('PrismaClientKnownRequestError: SQL syntax error at stack trace', {
      statusCode: ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(err, { generic: 'Safe fallback' }),
    ).toBe('Safe fallback');
  });

  it('maps timeout and network errors to localized messages', () => {
    const timeoutErr = new ApiResponseError('timeout', {
      statusCode: ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS.REQUEST_TIMEOUT,
    });
    const networkErr = new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' });
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(timeoutErr, { timeout: 'Timed out' }),
    ).toBe('Timed out');
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(networkErr, { network: 'No internet' }),
    ).toBe('No internet');
  });

  it('preserves safe domain ApiResponseError messages', () => {
    const domainErr = new ApiResponseError('Template key already exists for this library.', {
      statusCode: ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS.BAD_REQUEST,
    });
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(domainErr, { generic: 'Fallback' }),
    ).toBe('Template key already exists for this library.');
  });

  it('isolates query keys and scope keys across role, libraryId, branchId, and userId', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };
    expect(buildWhatsappTemplatesScopeKey(scopeA)).not.toBe(buildWhatsappTemplatesScopeKey(scopeB));
    expect(adminCommunicationWhatsappTemplatesQueryKeys.list(scopeA, { category: 'Finance' })).not.toEqual(
      adminCommunicationWhatsappTemplatesQueryKeys.list(scopeB, { category: 'Finance' }),
    );
  });

  it('exports stable skeleton keys and module-owned canonical root route', () => {
    expect(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS.length).toBe(3);
    expect(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS.length).toBe(4);
    expect(ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.ROOT).toBe(
      '/admin/admin_communication/communication_whatsapp_templates',
    );
  });
});
