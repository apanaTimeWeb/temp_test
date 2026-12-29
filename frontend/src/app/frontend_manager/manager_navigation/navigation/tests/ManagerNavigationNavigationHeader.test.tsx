// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import * as navApi from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { ApiResponseError } from '@/lib/api';
import ManagerNavigationHeader from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationHeader';
import messages from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';
import { createManagerNavigationTestQueryClient } from '@/app/frontend_manager/manager_navigation/navigation/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SAMPLE_NOTIFICATIONS = [
  { id: 'mgr-notif-1', title: 'Desk Admission Approval', description: 'New student admission registered for Desk #22 (Morning Shift).', time: '15m ago', category: 'Members', priority: 'high', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-2', title: 'Daily Cash Handover', description: 'Shift closing cash handover pending counter verification.', time: '1h ago', category: 'Settlement', priority: 'high', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-3', title: 'Desk Maintenance Ticket', description: 'Locker #08 latch fix marked resolved by technician.', time: '2h ago', category: 'Maintenance', priority: 'medium', isRead: false, branchName: 'Central Library' },
  { id: 'mgr-notif-4', title: 'Member Attendance Notice', description: 'Biometric scan sync completed for Morning Shift.', time: '1d ago', category: 'Attendance', priority: 'info', isRead: true, branchName: 'Central Library' },
];

const { toastMock, routerRefreshMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  return { toastMock, routerRefreshMock: vi.fn() };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: routerRefreshMock, push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/frontend_manager/manager_dashboard/dashboard_overview',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => <button type="button">Theme</button> }));

function renderHeader(props: { collapsed?: boolean; onMobileOpen?: () => void } = {}) {
  const onMobileOpen = props.onMobileOpen ?? vi.fn();
  const queryClient = createManagerNavigationTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationHeader
          collapsed={props.collapsed ?? false}
          onMobileOpen={onMobileOpen}
        />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('ManagerNavigationNavigationHeader notification dropdown contract', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    routerRefreshMock.mockReset();
    document.cookie = 'NEXT_LOCALE=en; path=/; max-age=3600';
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
    vi.spyOn(navApi, 'markAllManagerHeaderNotificationsRead').mockResolvedValue({
      success: true,
      message: 'All notifications marked as read',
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
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });

  it('toggles notifications popover on bell click and closes on Escape', async () => {
    renderHeader();

    const bellBtn = screen.getByTestId('manager-bell-btn');
    fireEvent.click(bellBtn);
    expect(screen.getByTestId('manager-notifications-dropdown')).toBeTruthy();
    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(await screen.findByText(/3 New/i)).toBeTruthy();

    expect(screen.getByText('Desk Admission Approval')).toBeTruthy();
    expect(screen.getByText('Daily Cash Handover')).toBeTruthy();
    expect(screen.getByText('Desk Maintenance Ticket')).toBeTruthy();

    const viewAllLink = screen.getByTestId('manager-notifications-view-all');
    expect(viewAllLink).toHaveAttribute(
      'href',
      '/frontend_manager/manager_communication/communication_notification_center',
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });

  it('marks all notifications as read with idempotency key when clicking "Mark all read"', async () => {
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications')
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: SAMPLE_NOTIFICATIONS,
        requestId: 'test-notif-list',
      })
      .mockResolvedValue({
        success: true,
        message: 'OK',
        data: SAMPLE_NOTIFICATIONS.map((item) => ({ ...item, isRead: true })),
        requestId: 'test-notif-list-after-clear',
      });

    renderHeader();

    fireEvent.click(screen.getByTestId('manager-bell-btn'));
    const markAllBtn = await screen.findByRole('button', { name: /Mark all read/i });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(screen.getByText('All caught up')).toBeTruthy();
    });
    expect(navApi.markAllManagerHeaderNotificationsRead).toHaveBeenCalledWith(expect.any(String));
    expect(toastMock.success).toHaveBeenCalledWith('All notifications marked as read', {
      id: 'manager-header-mark-all-read',
    });
  });

  it('marks single notification as read when clicked', async () => {
    renderHeader();

    fireEvent.click(screen.getByTestId('manager-bell-btn'));
    const itemBtn = await screen.findByText('Desk Admission Approval');
    fireEvent.click(itemBtn);

    await waitFor(() => {
      expect(navApi.markManagerHeaderNotificationRead).toHaveBeenCalledWith('mgr-notif-1', expect.any(String));
    });
  });

  it('renders empty state when backend returns zero notifications', async () => {
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValueOnce({
      success: true,
      message: 'OK',
      data: [],
      requestId: 'test-notif-empty',
    });

    renderHeader();
    fireEvent.click(screen.getByTestId('manager-bell-btn'));

    expect(await screen.findByText('No notifications yet')).toBeTruthy();
  });

  it('closes notifications popover when clicking outside', () => {
    renderHeader();

    fireEvent.click(screen.getByTestId('manager-bell-btn'));
    expect(screen.getByTestId('manager-notifications-dropdown')).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('manager-notifications-dropdown')).toBeNull();
  });

  it('shows retryable error state instead of empty state when notifications fetch fails', async () => {
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValueOnce({
      success: false,
      message: 'Service unavailable',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'SERVER_ERROR',
      statusCode: 500,
      requestId: 'test-notif-error',
    });

    renderHeader();
    fireEvent.click(screen.getByTestId('manager-bell-btn'));

    expect(await screen.findByTestId('manager-notifications-error')).toBeTruthy();
    expect(screen.queryByText('No notifications yet')).toBeNull();
    expect(screen.getByTestId('manager-notifications-retry')).toBeTruthy();
  });

  it('opens profile menu on click with role=menuitem (not hover-only)', () => {
    renderHeader();

    const trigger = screen.getByTestId('manager-account-menu-trigger');
    fireEvent.mouseEnter(trigger.parentElement!);
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Log out/i })).toBeTruthy();
  });

  it('maps thrown ApiResponseError(403) to FORBIDDEN toast and formats ISO notification timestamps', async () => {
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValueOnce({
      success: true,
      message: 'OK',
      data: [{
        id: 'iso-1',
        title: 'ISO Time Notice',
        description: 'Timestamp format check',
        createdAt: '2026-12-27T08:30:00.000Z',
        category: 'General',
        priority: 'info',
        isRead: false,
        branchName: 'Central Library',
      }],
      requestId: 'req-iso',
    });

    renderHeader();
    fireEvent.click(screen.getByTestId('manager-bell-btn'));
    expect(await screen.findByText('ISO Time Notice')).toBeTruthy();
    expect(screen.queryByText('2026-12-27T08:30:00.000Z')).toBeNull();

    vi.spyOn(navApi, 'markManagerHeaderNotificationRead').mockRejectedValueOnce(
      new ApiResponseError('Forbidden', { statusCode: 403, errorCode: 'AUTH.ACCESS.FORBIDDEN' }),
    );
    fireEvent.click(screen.getByText('ISO Time Notice'));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith(
        'You do not have permission to perform this action.',
        { id: 'AUTH.ACCESS.FORBIDDEN' },
      );
    });
  });

  it('switches NEXT_LOCALE cookie and refreshes router via compact header toggle and profile menu toggle', () => {
    renderHeader();

    const compactToggle = screen.getByTestId('manager_navigation-language-toggle');
    fireEvent.click(compactToggle);
    expect(document.cookie).toContain('NEXT_LOCALE=hi');
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('manager-account-menu-trigger'));
    const menuHiBtn = screen.getByTestId('manager_navigation-language-toggle-hi');
    fireEvent.click(menuHiBtn);
    expect(document.cookie).toContain('NEXT_LOCALE=hi');
    expect(routerRefreshMock).toHaveBeenCalledTimes(2);
  });

  it('uses server meta.total for unread badge when present (BUG-0034)', async () => {
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValueOnce({
      success: true,
      message: 'OK',
      meta: { total: 2, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      data: [{
        id: 'notif-1',
        title: 'Alert 1',
        description: 'Unread alert',
        createdAt: '2026-12-27T08:30:00.000Z',
        category: 'General',
        priority: 'info',
        isRead: false,
        branchName: 'Central Library',
      }],
      requestId: 'req-meta-total',
    });

    renderHeader();
    const bellBtn = screen.getByTestId('manager-bell-btn');
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toContain('2');
    });
  });
});
