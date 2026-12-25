import { AdminBranchProvider, useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AdminShellLogoutModal } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellLogoutModal';
import { AdminShellNotificationsMenu } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellNotificationsMenu';
import { ADMIN_NAVIGATION_SHELL_API, ADMIN_NAVIGATION_SHELL_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/config/admin_navigation_shell.url_config';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

function BranchSwitchProbe() {
  const { selectedBranchId, setSelectedBranchId } = useAdminBranch();
  return (
    <button type="button" onClick={() => setSelectedBranchId('br-2')}>
      branch:{selectedBranchId}
    </button>
  );
}

describe('Admin Navigation Shell Enhancements', () => {
  it('invalidates branch-scoped TanStack Query caches without wiping unrelated caches on branch switch', () => {
    const client = new QueryClient();
    const clearSpy = vi.spyOn(client, 'clear');
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');

    render(
      <QueryClientProvider client={client}>
        <AdminBranchProvider initialBranches={[{ id: 'br-1', name: 'Main', code: 'MN', status: 'Active', isMain: true }, { id: 'br-2', name: 'North', code: 'NR', status: 'Active', isMain: false }]}>
          <BranchSwitchProbe />
        </AdminBranchProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'branch:all' }));
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(clearSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'branch:br-2' })).toBeTruthy();
  });

  it('renders AdminShellLogoutModal portal dialog and triggers cancel/confirm actions', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <AdminShellLogoutModal
        open
        userName="Admin User"
        userEmail="admin@example.com"
        title="Sign out"
        description="End your session?"
        cancelLabel="Cancel"
        confirmLabel="Confirm"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByTestId('admin-logout-cancel'));
    fireEvent.click(screen.getByTestId('admin-logout-confirm'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders unread count badge and triggers mark-all-read in notifications menu', () => {
    const onMarkAllRead = vi.fn();
    render(
      <AdminShellNotificationsMenu
        menuRef={createRef<HTMLDivElement>()}
        isOpen
        unreadCount={1}
        notifications={[{ id: 'n1', title: 'Alert', description: 'Seat gap', time: '1m', category: 'Ops', priority: 'high', read: false, branch: 'Main' }]}
        onToggleOpen={vi.fn()}
        onClose={vi.fn()}
        onMarkAllRead={onMarkAllRead}
        onMarkAsRead={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
  });

  it('exposes canonical shell routes and API endpoints', () => {
    expect(ADMIN_NAVIGATION_SHELL_ROUTES.PROFILE).toBe('/admin/admin_settings/settings_profile');
    expect(ADMIN_NAVIGATION_SHELL_ROUTES.NOTIFICATION_CENTER).toBe('/admin/admin_communication/communication_notification_center');
    expect(ADMIN_NAVIGATION_SHELL_API.BRANCHES).toBe('/api/v1/admin/navigation/branches');
    expect(ADMIN_NAVIGATION_SHELL_API.NOTIFICATION_MARK_READ('abc/1')).toBe('/api/v1/admin/navigation/notifications/abc%2F1/read');
  });

  it('safely returns null when AdminShellLogoutModal is closed', () => {
    render(
      <AdminShellLogoutModal
        open={false}
        userName="Admin User"
        title="Sign out"
        description="End your session?"
        cancelLabel="Cancel"
        confirmLabel="Confirm"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
