import '@testing-library/jest-dom/vitest';
import { ManagerCommunicationWhatsappTemplatesHubNav } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesHubNav';
import { ManagerCommunicationWhatsappTemplatesHarness } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/tests/harness/ManagerCommunicationWhatsappTemplatesHarness';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('ManagerCommunicationWhatsappTemplatesHubNav', () => {
  it('renders accessible messaging hub links with Templates marked active in EN', () => {
    render(
      <ManagerCommunicationWhatsappTemplatesHarness locale="en">
        <ManagerCommunicationWhatsappTemplatesHubNav />
      </ManagerCommunicationWhatsappTemplatesHarness>,
    );

    const nav = screen.getByTestId('manager_whatsapp_templates-hub-nav');
    expect(nav).toHaveAttribute('aria-label', 'Messaging Hub Navigation');

    const inbox = screen.getByTestId('manager_whatsapp_templates-hub-link-inbox');
    const logs = screen.getByTestId('manager_whatsapp_templates-hub-link-whatsapp-logs');
    const templates = screen.getByTestId('manager_whatsapp_templates-hub-link-templates');

    expect(inbox).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_notification_center');
    expect(inbox).not.toHaveAttribute('aria-current');
    expect(inbox).toHaveTextContent('Inbox & Notices');

    expect(logs).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_logs');
    expect(logs).not.toHaveAttribute('aria-current');
    expect(logs).toHaveTextContent('WhatsApp Logs');

    expect(templates).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_templates');
    expect(templates).toHaveAttribute('aria-current', 'page');
    expect(templates).toHaveTextContent('Templates');
  });

  it('renders Hindi translations when locale is hi', () => {
    render(
      <ManagerCommunicationWhatsappTemplatesHarness locale="hi">
        <ManagerCommunicationWhatsappTemplatesHubNav />
      </ManagerCommunicationWhatsappTemplatesHarness>,
    );

    expect(screen.getByTestId('manager_whatsapp_templates-hub-nav')).toHaveAttribute('aria-label', 'मैसेजिंग हब नेविगेशन');
    expect(screen.getByTestId('manager_whatsapp_templates-hub-link-inbox')).toHaveTextContent('इनबॉक्स व सूचनाएँ');
    expect(screen.getByTestId('manager_whatsapp_templates-hub-link-whatsapp-logs')).toHaveTextContent('WhatsApp लॉग्स');
    expect(screen.getByTestId('manager_whatsapp_templates-hub-link-templates')).toHaveTextContent('टेम्पलेट्स');
  });
});
