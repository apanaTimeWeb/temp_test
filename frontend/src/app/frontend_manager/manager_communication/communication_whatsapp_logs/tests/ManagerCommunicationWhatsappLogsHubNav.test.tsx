import '@testing-library/jest-dom/vitest';
import { ManagerCommunicationWhatsappLogsHubNav } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsHubNav';
import hiMessages from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/locales/manager_communication_whatsapp_logs_domain_hi.json';
import { ManagerCommunicationWhatsappLogsHarness } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/tests/harness/ManagerCommunicationWhatsappLogsHarness';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

describe('ManagerCommunicationWhatsappLogsHubNav', () => {
  it('renders accessible messaging hub links with WhatsApp Logs marked active in EN', () => {
    render(
      <ManagerCommunicationWhatsappLogsHarness>
        <ManagerCommunicationWhatsappLogsHubNav />
      </ManagerCommunicationWhatsappLogsHarness>,
    );

    const nav = screen.getByTestId('manager_whatsapp_logs-hub-nav');
    expect(nav).toHaveAttribute('aria-label', 'Messaging Hub Navigation');

    const inbox = screen.getByTestId('manager_whatsapp_logs-hub-link-inbox');
    const logs = screen.getByTestId('manager_whatsapp_logs-hub-link-whatsapp-logs');
    const templates = screen.getByTestId('manager_whatsapp_logs-hub-link-templates');

    expect(inbox).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_notification_center');
    expect(inbox).not.toHaveAttribute('aria-current');
    expect(inbox).toHaveTextContent('Inbox & Notices');

    expect(logs).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_logs');
    expect(logs).toHaveAttribute('aria-current', 'page');
    expect(logs).toHaveTextContent('WhatsApp Logs');

    expect(templates).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_templates');
    expect(templates).not.toHaveAttribute('aria-current');
    expect(templates).toHaveTextContent('Templates');
  });

  it('renders Hindi translations when locale is hi', () => {
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <ManagerCommunicationWhatsappLogsHubNav />
      </NextIntlClientProvider>,
    );

    expect(screen.getByTestId('manager_whatsapp_logs-hub-nav')).toHaveAttribute('aria-label', 'मैसेजिंग हब नेविगेशन');
    expect(screen.getByTestId('manager_whatsapp_logs-hub-link-inbox')).toHaveTextContent('इनबॉक्स व सूचनाएँ');
    expect(screen.getByTestId('manager_whatsapp_logs-hub-link-whatsapp-logs')).toHaveTextContent('WhatsApp लॉग्स');
    expect(screen.getByTestId('manager_whatsapp_logs-hub-link-templates')).toHaveTextContent('टेम्पलेट्स');
  });
});
