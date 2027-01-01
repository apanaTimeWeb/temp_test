import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let mockPathname = '/admin/admin_dashboard';

vi.mock('next/navigation', () => ({ usePathname: () => mockPathname }));
vi.mock('next-themes', () => ({ ThemeProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminQueryProvider', () => ({ AdminQueryProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellHeader', () => ({
  AdminShellHeader: ({ onMobileOpen }: { onMobileOpen?: () => void }) => <button type="button" onClick={onMobileOpen}>Open mobile navigation</button>,
}));
vi.mock('@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebar', () => ({
  AdminNavigationSidebar: ({ mobileOpen, onMobileClose }: { mobileOpen?: boolean; onMobileClose?: () => void }) => (
    <div data-testid="admin-sidebar" data-mobile-open={String(Boolean(mobileOpen))}>
      <button type="button" onClick={onMobileClose}>Close mobile navigation</button>
    </div>
  ),
}));

import { AdminShellRoute } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellRoute';

describe('AdminShellRoute mobile navigation contract', () => {
  const originalLocation = window.location;
  const mockReplace = vi.fn();

  beforeEach(() => {
    mockPathname = '/admin/admin_dashboard';
    window.localStorage.clear();
    mockReplace.mockReset();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, pathname: mockPathname, replace: mockReplace },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('connects the header trigger, sidebar open state, and close action', () => {
    render(<AdminShellRoute><p>Dashboard content</p></AdminShellRoute>);
    const sidebar = screen.getByTestId('admin-sidebar');
    expect(sidebar.getAttribute('data-mobile-open')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Open mobile navigation' }));
    expect(sidebar.getAttribute('data-mobile-open')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Close mobile navigation' }));
    expect(sidebar.getAttribute('data-mobile-open')).toBe('false');
  });

  it('does not wrap non-admin routes in the admin shell', () => {
    mockPathname = '/auth/login';
    render(<AdminShellRoute><p>Login content</p></AdminShellRoute>);
    expect(screen.getByText('Login content')).toBeTruthy();
    expect(screen.queryByTestId('admin-sidebar')).toBeNull();
  });

  it('redirects manager-only sessions away from /admin and unmounts the admin shell', async () => {
    window.localStorage.setItem('auth_token_manager', 'mgr-token');
    render(<AdminShellRoute><p>Dashboard content</p></AdminShellRoute>);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/manager');
    });
    expect(screen.getByTestId('admin-shell-role-redirect')).toBeTruthy();
    expect(screen.queryByTestId('admin-sidebar')).toBeNull();
  });

  it('redirects superadmin-only sessions away from /admin', async () => {
    window.localStorage.setItem('auth_token_superadmin', 'sa-token');
    render(<AdminShellRoute><p>Dashboard content</p></AdminShellRoute>);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/superadmin');
    });
    expect(screen.queryByTestId('admin-sidebar')).toBeNull();
  });

  it('keeps the admin shell mounted when an admin session coexists with a manager session', () => {
    window.localStorage.setItem('auth_token_admin', 'adm-token');
    window.localStorage.setItem('auth_token_manager', 'mgr-token');
    render(<AdminShellRoute><p>Dashboard content</p></AdminShellRoute>);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByTestId('admin-sidebar')).toBeTruthy();
  });
});
