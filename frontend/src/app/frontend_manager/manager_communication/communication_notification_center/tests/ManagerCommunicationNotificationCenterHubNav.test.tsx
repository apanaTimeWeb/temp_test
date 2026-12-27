import '@testing-library/jest-dom/vitest';
import { ManagerCommunicationNotificationCenterHubNav } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_views/ManagerCommunicationNotificationCenterHubNav';
import { ManagerCommunicationNotificationCenterHarness } from '@/app/frontend_manager/manager_communication/communication_notification_center/tests/harness/ManagerCommunicationNotificationCenterHarness';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('ManagerCommunicationNotificationCenterHubNav', () => {
  it('renders accessible messaging hub links with Inbox & Notices marked active in EN', () => {
    render(
      <ManagerCommunicationNotificationCenterHarness locale="en">
        <ManagerCommunicationNotificationCenterHubNav />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    const nav = screen.getByTestId('manager_notification_center-hub-nav');
    expect(nav).toHaveAttribute('aria-label', 'Messaging Hub Navigation');

    const inbox = screen.getByTestId('manager_notification_center-hub-link-inbox');
    const logs = screen.getByTestId('manager_notification_center-hub-link-whatsapp-logs');
    const templates = screen.getByTestId('manager_notification_center-hub-link-templates');

    expect(inbox).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_notification_center');
    expect(inbox).toHaveAttribute('aria-current', 'page');
    expect(inbox).toHaveTextContent('Inbox & Notices');

    expect(logs).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_logs');
    expect(logs).not.toHaveAttribute('aria-current');
    expect(logs).toHaveTextContent('WhatsApp Logs');

    expect(templates).toHaveAttribute('href', '/frontend_manager/manager_communication/communication_whatsapp_templates');
    expect(templates).not.toHaveAttribute('aria-current');
    expect(templates).toHaveTextContent('Templates');
  });

  it('renders Hindi translations when locale is hi', () => {
    render(
      <ManagerCommunicationNotificationCenterHarness locale="hi">
        <ManagerCommunicationNotificationCenterHubNav />
      </ManagerCommunicationNotificationCenterHarness>,
    );

    expect(screen.getByTestId('manager_notification_center-hub-nav')).toHaveAttribute('aria-label', 'मैसेजिंग हब नेविगेशन');
    expect(screen.getByTestId('manager_notification_center-hub-link-inbox')).toHaveTextContent('इनबॉक्स व सूचनाएँ');
    expect(screen.getByTestId('manager_notification_center-hub-link-whatsapp-logs')).toHaveTextContent('WhatsApp लॉग्स');
    expect(screen.getByTestId('manager_notification_center-hub-link-templates')).toHaveTextContent('टेम्पलेट्स');
  });
});
