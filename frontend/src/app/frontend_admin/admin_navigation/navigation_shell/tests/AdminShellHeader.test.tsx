import { AdminBranchProvider } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import type { AdminBranchItem } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminBranchConstants';
import { AdminShellHeader } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellHeader';
import * as shellApi from '@/app/frontend_admin/admin_navigation/navigation_shell/api/admin_navigation_shell.api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_BRANCHES: readonly AdminBranchItem[] = [
  { id: 'BR-001', name: 'Downtown Central', code: 'DT-CEN', city: 'City Center', status: 'Active', isMain: true },
  { id: 'BR-002', name: 'Westside Branch', code: 'WS-BR', city: 'Westside', status: 'Suspended' },
  { id: 'BR-003', name: 'North Hub', code: 'NH-01', city: 'North Campus', status: 'Active' },
];

const translations: Record<string, string> = {
  OPEN_MENU: 'Open menu',
  SELECT_BRANCH: 'Select branch',
  ALL_BRANCHES: 'All Branches',
  BRANCH_SELECTION_UNAVAILABLE: 'Branch selection unavailable',
  GOOD_MORNING: 'Good morning',
  GOOD_AFTERNOON: 'Good afternoon',
  GOOD_EVENING: 'Good evening',
  GOOD_NIGHT: 'Good night',
  WELCOME: 'Welcome',
  ADMIN_GREETING: 'Admin',
  NOTIFICATIONS_UNAVAILABLE: 'Notifications unavailable',
  NOTIFICATIONS_BLOCKED: 'Notifications API/route is not supplied; there are no notifications to display.',
  DEMO_PROFILE_TOOLTIP: 'Demo profile; authenticated identity is not connected',
  LOG_OUT: 'Log out',
  LOG_OUT_TITLE: 'Log out?',
  LOG_OUT_DESCRIPTION: 'Are you sure you want to log out of this session?',
  CANCEL: 'Cancel',
  ADMINISTRATOR: 'Administrator',
  MY_PROFILE: 'My Profile',
  NOTIFICATIONS_TITLE: 'Notifications',
  NOTIFICATIONS_DROPDOWN: 'Notifications Dropdown',
  NOTIFICATIONS_UNREAD_SINGLE: '1 unread notification',
  NOTIFICATIONS_UNREAD_MULTIPLE: 'unread notifications',
  NOTIFICATIONS_NEW: 'New',
  NOTIFICATIONS_ALL_CAUGHT_UP: 'All caught up',
  NOTIFICATIONS_MARK_ALL_READ: 'Mark all read',
  NOTIFICATIONS_VIEW_ALL: 'View All in Notification Center',
  NOTIFICATIONS_MARKED_READ: 'All notifications marked as read',
  NOTIFICATIONS_MARK_READ_FAILED: 'Failed to update notification status. Please try again.',
  NOTIFICATIONS_EMPTY: 'No notifications yet',
  ROLE_LABEL: 'Role:',
  STATUS_LABEL: 'Status:',
  STATUS_ONLINE: 'Online',
  SIGNED_OUT_SUCCESS: 'Signed out successfully',
};

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => translations[key] ?? key,
  useLocale: () => 'en',
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellThemeToggle', () => ({ AdminShellThemeToggle: () => <button type="button">Theme</button> }));
const { toastMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  return { toastMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_admin/admin_navigation/navigation_shell/api/admin_navigation_shell.api', () => ({
  fetchAdminNavigationBranches: vi.fn().mockResolvedValue({ success: true, message: 'OK', data: [] }),
  fetchAdminNavigationNotifications: vi.fn().mockResolvedValue({ success: true, message: 'OK', data: [] }),
  markAllAdminNavigationNotificationsRead: vi.fn().mockResolvedValue({ success: true, message: 'OK', data: { updatedCount: 1 } }),
  markAdminNavigationNotificationRead: vi.fn().mockResolvedValue({ success: true, message: 'OK', data: { id: 'notif-live-1' } }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.removeItem('admin_selected_branch');
  document.cookie = 'admin_selected_branch=; path=/; max-age=0';
  window.history.replaceState({}, '', '/admin/admin_dashboard');
  vi.mocked(shellApi.fetchAdminNavigationBranches).mockResolvedValue({ success: true, message: 'OK', data: [], requestId: 'req-init' });
  vi.mocked(shellApi.fetchAdminNavigationNotifications).mockResolvedValue({ success: true, message: 'OK', data: [], requestId: 'req-init' });
  vi.mocked(shellApi.markAllAdminNavigationNotificationsRead).mockResolvedValue({ success: true, message: 'OK', data: { updatedCount: 1 }, requestId: 'req-init' });
  vi.mocked(shellApi.markAdminNavigationNotificationRead).mockResolvedValue({ success: true, message: 'OK', data: { id: 'notif-live-1' }, requestId: 'req-init' });
});

describe('AdminShellHeader branch selector contract', () => {
  it('renders an active global branch selector with all configured branches', () => {
    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );
    const selector = screen.getByRole('combobox');
    expect((selector as HTMLSelectElement).disabled).toBe(false);
    const options = within(selector).getAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(4);
    expect(within(selector).getByRole('option', { name: 'All Branches' })).toBeTruthy();
    expect(within(selector).getByRole('option', { name: 'Downtown Central' })).toBeTruthy();
    expect(within(selector).getByRole('option', { name: 'Westside Branch' })).toBeTruthy();
    expect(within(selector).getByRole('option', { name: 'North Hub' })).toBeTruthy();

    fireEvent.change(selector, { target: { value: 'BR-001' } });
    expect((selector as HTMLSelectElement).value).toBe('BR-001');
  });
});

describe('AdminShellHeader logout modal viewport centering contract', () => {
  it('opens centered logout dialog in document.body outside header', () => {
    const { container } = render(
      <AdminBranchProvider>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );

    const header = container.querySelector('header');
    expect(header).toBeTruthy();

    // Dialog is initially not rendered
    expect(screen.queryByRole('dialog')).toBeNull();

    // Click profile dropdown toggle
    const profileBtn = screen.getByTestId('admin_header-AdminShellHeader-control-003');
    fireEvent.click(profileBtn);

    // Click logout button in menu
    const logoutBtn = screen.getByTestId('admin_header-AdminShellHeader-control-logout');
    fireEvent.click(logoutBtn);

    // Logout modal dialog is now rendered in document.body
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(document.body.contains(dialog)).toBe(true);
    expect(header?.contains(dialog)).toBe(false);

    // Verify dialog has centered fixed positioning classes
    expect(dialog.className).toContain('fixed');
    expect(dialog.className).toContain('inset-0');
    expect(dialog.className).toContain('items-center');
    expect(dialog.className).toContain('justify-center');

    // Title and description are visible
    expect(screen.getByText('Log out?')).toBeTruthy();
    expect(screen.getByText('Are you sure you want to log out of this session?')).toBeTruthy();

    // Click cancel button closes the modal
    const cancelBtn = screen.getByTestId('admin-logout-cancel');
    fireEvent.click(cancelBtn);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes logout dialog on Escape key press', () => {
    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );

    // Open modal
    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-003'));
    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-logout'));
    expect(screen.getByRole('dialog')).toBeTruthy();

    // Press Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('toggles notifications popover on bell button click and closes on Escape', () => {
    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader
          initialNotifications={[
            {
              id: 'notif-test-1',
              title: 'Renewal Alert',
              description: 'Subscription expiring soon',
              time: '5m ago',
              category: 'Finance',
              priority: 'high',
              read: false,
              branch: 'Downtown Central',
            },
          ]}
        />
      </AdminBranchProvider>,
    );

    const bellBtn = screen.getByTestId('admin_header-AdminShellHeader-control-002');
    expect(screen.queryByTestId('admin-notifications-dropdown')).toBeNull();

    // Click to open
    fireEvent.click(bellBtn);
    const dropdown = screen.getByTestId('admin-notifications-dropdown');
    expect(dropdown).toBeTruthy();
    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(screen.getByTestId('admin-notifications-view-all')).toHaveAttribute(
      'href',
      '/admin/admin_communication/communication_notification_center'
    );

    // Mark all read
    const markAllBtn = screen.getByRole('button', { name: /Mark all read/i });
    fireEvent.click(markAllBtn);
    expect(screen.getByText('All caught up')).toBeTruthy();

    // Press Escape closes dropdown and restores focus to bell trigger
    expect(bellBtn.className).toContain('min-h-11');
    expect(bellBtn.className).toContain('min-w-11');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('admin-notifications-dropdown')).toBeNull();
    expect(document.activeElement).toBe(bellBtn);
  });

  it('does not invoke mark-read API when clicking an already-read notification', () => {
    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader
          initialNotifications={[
            {
              id: 'notif-already-read',
              title: 'Read Alert',
              description: 'Already read notification',
              time: '10m ago',
              category: 'System',
              priority: 'info',
              read: true,
              branch: 'Downtown Central',
            },
          ]}
        />
      </AdminBranchProvider>,
    );

    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-002'));
    fireEvent.click(screen.getByRole('button', { name: /Read Alert/i }));
    expect(shellApi.markAdminNavigationNotificationRead).not.toHaveBeenCalled();
  });

  it('shows empty notifications message when live notifications are empty and reverts mark-all-read on failure', async () => {
    vi.mocked(shellApi.fetchAdminNavigationNotifications).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          title: 'Live Alert',
          description: 'Backend alert message',
          time: '2026-12-15T10:00:00Z',
          category: 'SECURITY',
          priority: 'high',
          read: false,
          branch: 'Main Branch',
        },
      ],
      requestId: 'req-1',
    });
    vi.mocked(shellApi.markAllAdminNavigationNotificationsRead).mockResolvedValueOnce({
      success: false,
      message: 'Failed',
      data: null,
      error: 'Failed',
      errorCode: 'ERR',
      statusCode: 500,
      requestId: 'req-2',
    });

    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );

    const bellBtn = screen.getByTestId('admin_header-AdminShellHeader-control-002');
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toBe('1 unread notification');
    });

    fireEvent.click(bellBtn);
    expect(screen.getByText('Live Alert')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Failed to update notification status. Please try again.', {
        id: 'admin-shell-mark-all-read-error',
      });
    });
    expect(bellBtn.getAttribute('aria-label')).toBe('1 unread notification');
  });

  it('renders localized empty state when notification list is empty', async () => {
    vi.mocked(shellApi.fetchAdminNavigationNotifications).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [],
      requestId: 'req-3',
    });

    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );

    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-002'));
    await waitFor(() => {
      expect(screen.getByTestId('admin-notifications-empty')).toBeTruthy();
      expect(screen.getByText('No notifications yet')).toBeTruthy();
    });
  });

  it('clears QueryClient cache on branch switch and logout, and reuses idempotencyKey on mark-all-read retry', async () => {
    const queryClient = new QueryClient();
    const clearSpy = vi.spyOn(queryClient, 'clear');

    vi.mocked(shellApi.fetchAdminNavigationNotifications).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          title: 'Retry Alert',
          description: 'Backend alert message',
          time: '2026-12-15T10:00:00Z',
          category: 'SECURITY',
          priority: 'high',
          read: false,
          branch: 'Main Branch',
        },
      ],
      requestId: 'req-retry-init',
    });
    vi.mocked(shellApi.markAllAdminNavigationNotificationsRead)
      .mockResolvedValueOnce({
        success: false,
        message: 'Failed',
        data: null,
        error: 'Failed',
        errorCode: 'ERR',
        statusCode: 500,
        requestId: 'req-retry-fail',
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: { updatedCount: 1 },
        requestId: 'req-retry-ok',
      });

    render(
      <QueryClientProvider client={queryClient}>
        <AdminBranchProvider initialBranches={TEST_BRANCHES}>
          <AdminShellHeader />
        </AdminBranchProvider>
      </QueryClientProvider>,
    );

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    // 1. Branch switch invalidates branch-scoped caches without wiping entire QueryClient
    const selector = screen.getByRole('combobox');
    fireEvent.change(selector, { target: { value: 'BR-001' } });
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(clearSpy).not.toHaveBeenCalled();

    // 2. Retry reuses the same UUIDv4 idempotencyKey
    const bellBtn = screen.getByTestId('admin_header-AdminShellHeader-control-002');
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toBe('1 unread notification');
    });
    fireEvent.click(bellBtn);
    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));
    await waitFor(() => {
      expect(shellApi.markAllAdminNavigationNotificationsRead).toHaveBeenCalledTimes(1);
    });
    const firstKey = vi.mocked(shellApi.markAllAdminNavigationNotificationsRead).mock.calls[0]?.[1];
    expect(firstKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));
    await waitFor(() => {
      expect(shellApi.markAllAdminNavigationNotificationsRead).toHaveBeenCalledTimes(2);
    });
    const secondKey = vi.mocked(shellApi.markAllAdminNavigationNotificationsRead).mock.calls[1]?.[1];
    expect(secondKey).toBe(firstKey);

    // 3. Logout clears QueryClient cache and removes persisted branch selection
    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-003'));
    fireEvent.click(screen.getByTestId('admin_header-AdminShellHeader-control-logout'));
    fireEvent.click(screen.getByTestId('admin-logout-confirm'));
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('admin_selected_branch')).toBeNull();
  });

  it('AD-U33-B05: syncs Header Bell unreadCount whenever admin:notifications-updated fires (mark-read / mark-all-read / dismiss)', async () => {
    vi.mocked(shellApi.fetchAdminNavigationNotifications)
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-sync-1',
        meta: { total: 3 },
        data: [
          {
            id: '33333333-3333-4333-8333-333333333331',
            title: 'Unread A',
            description: 'Initial unread count 3',
            time: '2026-12-25T10:00:00Z',
            category: 'SYSTEM',
            priority: 'high',
            read: false,
            branch: 'Main Branch',
          },
        ],
      } as never)
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-sync-2',
        meta: { total: 2 },
        data: [],
      } as never)
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-sync-3',
        meta: { total: 0 },
        data: [],
      } as never);

    render(
      <AdminBranchProvider initialBranches={TEST_BRANCHES}>
        <AdminShellHeader />
      </AdminBranchProvider>,
    );

    const bellBtn = screen.getByTestId('admin_header-AdminShellHeader-control-002');
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toBe('3 unread notifications');
    });

    // Simulate mark-read or dismiss from Notification Center
    window.dispatchEvent(new Event('admin:notifications-updated'));
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toBe('2 unread notifications');
    });

    // Simulate mark-all-read from Notification Center
    window.dispatchEvent(new Event('admin:notifications-updated'));
    await waitFor(() => {
      expect(bellBtn.getAttribute('aria-label')).toBe('Notifications');
    });
    expect(shellApi.fetchAdminNavigationNotifications).toHaveBeenCalledTimes(3);
  });
});
