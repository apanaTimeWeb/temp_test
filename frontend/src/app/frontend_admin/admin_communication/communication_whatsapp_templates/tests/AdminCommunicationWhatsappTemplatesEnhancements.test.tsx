import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import {
  adminCommunicationWhatsappTemplatesQueryKeys,
  buildWhatsappTemplatesScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import AdminCommunicationWhatsappTemplatesCard from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesCard';
import AdminCommunicationWhatsappTemplatesEditModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesEditModal';
import {
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS,
  ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/config/admin_communication_whatsapp_templates.url_config';
import tplHi from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/locales/admin_communication_whatsapp_templates_hi.json';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

afterEach(() => cleanup());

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

  it('suppresses all 5xx and PG/TypeORM keywords in error sanitizer', () => {
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('Opaque internal failure', { statusCode: 500 }),
        { generic: 'Safe fallback' },
      ),
    ).toBe('Safe fallback');
    expect(
      resolveAdminCommunicationWhatsappTemplatesErrorMessage(
        new ApiResponseError('duplicate key value violates unique constraint', { statusCode: 400 }),
        { generic: 'Safe fallback' },
      ),
    ).toBe('Safe fallback');
  });

  it('renders HI localized EditModal validation and Card badges', async () => {
    render(
      <NextIntlClientProvider locale="hi" messages={tplHi}>
        <AdminCommunicationWhatsappTemplatesCard
          template={{
            id: 'tpl-hi-1',
            labelKey: 'WHATSAPP_TEMPLATE_WELCOME',
            customTitle: 'Welcome HI',
            icon: '💬',
            body: 'Hi {name}',
            category: 'Onboarding',
            triggerEvent: 'MEMBER_ADMISSION_CREATED',
            dispatchMode: 'auto_api_single',
          }}
          libraryName="SmartLib"
          isSelected={false}
          onCopy={vi.fn()}
          onEdit={vi.fn()}
          onTest={vi.fn()}
          formatPreview={(b) => b}
        />
        <AdminCommunicationWhatsappTemplatesEditModal
          showEditModal
          setShowEditModal={vi.fn()}
          editingTemplate={null}
          formTitle=""
          setFormTitle={vi.fn()}
          formCategory="Onboarding"
          setFormCategory={vi.fn()}
          formTrigger=""
          setFormTrigger={vi.fn()}
          formBody=""
          setFormBody={vi.fn()}
          formDispatchMode="auto_api_single"
          setFormDispatchMode={vi.fn()}
          setFormIcon={vi.fn()}
          onSaveTemplate={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('स्थानीय टेम्पलेट')).toBeInTheDocument();
    expect(screen.getByText('पूर्वावलोकन')).toBeInTheDocument();
    expect(screen.getByText('1 टोकन')).toBeInTheDocument();
    expect(screen.getByText('WhatsApp टेम्पलेट बनाएं')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin_communication-wa-template-save-btn'));
    expect(await screen.findByText('टेम्पलेट शीर्षक आवश्यक है।')).toBeInTheDocument();
    expect(await screen.findByText('टेम्पलेट संदेश सामग्री आवश्यक है।')).toBeInTheDocument();
  });
});
