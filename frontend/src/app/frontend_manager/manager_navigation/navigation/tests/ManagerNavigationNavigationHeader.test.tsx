// @vitest-environment jsdom
import * as navApi from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import ManagerNavigationHeader from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationHeader';
import messages from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SAMPLE_NOTIFICATIONS = [
  { id: 'mgr-notif-1', title: 'Desk Admission Approval', description: 'New student admission registered for Desk #22 (Morning Shift).', time: '15m ago', category: 'Members', priority: 'high', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-2', title: 'Daily Cash Handover', description: 'Shift closing cash handover pending counter verification.', time: '1h ago', category: 'Settlement', priority: 'high', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-3', title: 'Desk Maintenance Ticket', description: 'Locker #08 latch fix marked resolved by technician.', time: '2h ago', category: 'Maintenance', priority: 'medium', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-4', title: 'Member Attendance Notice', description: 'Biometric scan sync completed for Morning Shift.', time: '1d ago', category: 'Attendance', priority: 'info', isRead: true, branchName: 'Central Library' },
];

const { toastMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  return { toastMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => <button type="button">Theme</button> }));

function renderHeader(props: { collapsed?: boolean; onMobileOpen?: () => void } = {}) {
  const onMobileOpen = props.onMobileOpen ?? vi.fn();
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ManagerNavigationHeader
        collapsed={props.collapsed ?? false}
        onMobileOpen={onMobileOpen}
      />
    </NextIntlClientProvider>,
  );
}

describe('ManagerNavigationNavigationHeader notification dropdown contract', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValue({
      success: true,
      message: 'OK',
      data: SAMPLE_NOTIFICATIONS,
      requestId: 'test-notif-list',
    });
    vi.spyOn(navApi, 'markManagerHeaderNotificationRead').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {},
      requestId: 'test-notif-read',
    });
    vi.spyOn(navApi, 'clearAllManagerHeaderNotifications').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {},
      requestId: 'test-notif-clear',
    });
  });

  it('renders the header with notification bell and unread dot', () => {
    renderHeader();

    expect(screen.getByTestId('manager-header')).toBeTruthy();
    const bellBtn = screen.getByTestId('manager-bell-btn');
    expect(bellBtn).toBeTruthy();
    expect(bellBtn.getAttribute('aria-expanded')).toBe('false');

    // Popover is closed initially
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });

  it('toggles notifications popover on bell click and closes on Escape', async () => {
    renderHeader();

    const bellBtn = screen.getByTestId('manager-bell-btn');

    // Open notifications
    fireEvent.click(bellBtn);
    expect(screen.getByTestId('manager-notifications-dropdown')).toBeTruthy();
    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(await screen.findByText(/3 New/i)).toBeTruthy();

    // Verify manager operational notifications exist
    expect(screen.getByText('Desk Admission Approval')).toBeTruthy();
    expect(screen.getByText('Daily Cash Handover')).toBeTruthy();
    expect(screen.getByText('Desk Maintenance Ticket')).toBeTruthy();

    // Verify link to Notification Center
    const viewAllLink = screen.getByTestId('manager-notifications-view-all');
    expect(viewAllLink).toHaveAttribute(
      'href',
      '/frontend_manager/manager_communication/communication_notification_center'
    );

    // Escape closes popover
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });

  it('marks all notifications as read when clicking "Mark all read"', async () => {
    renderHeader();

    const bellBtn = screen.getByTestId('manager-bell-btn');
    fireEvent.click(bellBtn);

    const markAllBtn = await screen.findByRole('button', { name: /Mark all read/i });
    expect(markAllBtn).toBeTruthy();

    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(screen.getByText('All caught up')).toBeTruthy();
    });
    expect(toastMock.success).toHaveBeenCalledWith('All notifications marked as read', {
      id: 'manager-header-mark-all-read',
    });
  });

  it('marks single notification as read when clicked', async () => {
    renderHeader();

    const bellBtn = screen.getByTestId('manager-bell-btn');
    fireEvent.click(bellBtn);

    expect(await screen.findByText(/3 New/i)).toBeTruthy();

    // Click on the first notification
    const firstNotif = screen.getByText('Desk Admission Approval');
    fireEvent.click(firstNotif);

    // Unread count should now be 2 New
    await waitFor(() => {
      expect(screen.getByText(/2 New/i)).toBeTruthy();
    });
  });

  it('closes notifications popover when clicking outside', () => {
    renderHeader();

    const bellBtn = screen.getByTestId('manager-bell-btn');
    fireEvent.click(bellBtn);
    expect(screen.getByTestId('manager-notifications-dropdown')).toBeTruthy();

    // Click outside
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });
});
