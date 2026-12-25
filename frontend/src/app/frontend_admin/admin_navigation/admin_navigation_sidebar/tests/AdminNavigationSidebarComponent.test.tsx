import en from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_en.json';
import { AdminNavigationSidebar } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebar';
import { ADMIN_NAVIGATION_GROUPS } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUsePathname = vi.fn(() => ADMIN_ROUTES.DASHBOARD_OVERVIEW as string);

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_NAVIGATION as Record<string, string>)[key] ?? key,
}));

describe('AdminNavigationSidebar component', () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue(ADMIN_ROUTES.DASHBOARD_OVERVIEW);
  });

  it('auto-expands the active group, highlights the active submodule, and toggles group accordions', () => {
    render(<AdminNavigationSidebar />);

    const overviewLink = screen.getByRole('link', { name: 'Dashboard Overview' });
    expect(overviewLink.getAttribute('aria-current')).toBe('page');

    const membersButton = screen.getByRole('button', { name: 'Members' });
    expect(membersButton.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(membersButton);
    expect(membersButton.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Members Directory' })).toBeNull();
    fireEvent.click(membersButton);
    expect(membersButton.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Members Directory' })).toBeTruthy();
  });

  it('filters groups by translated label/href and clears empty search state', () => {
    render(<AdminNavigationSidebar />);

    const searchInput = screen.getByPlaceholderText('Search modules...');
    fireEvent.change(searchInput, { target: { value: 'WhatsApp' } });

    expect(screen.getByRole('link', { name: 'WhatsApp Templates' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'WhatsApp Logs' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Dashboard Overview' })).toBeNull();

    fireEvent.change(searchInput, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByTestId('admin-sidebar-search-empty')).toBeTruthy();

    fireEvent.click(screen.getByTestId('admin-sidebar-search-empty-clear'));
    expect((searchInput as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('link', { name: 'Dashboard Overview' })).toBeTruthy();
  });

  it('renders primary domain icon links in collapsed mode and invokes toggle/mobile close handlers', () => {
    const onToggle = vi.fn();
    const onMobileClose = vi.fn();

    const { rerender } = render(<AdminNavigationSidebar collapsed onToggle={onToggle} />);
    expect(screen.getAllByRole('link')).toHaveLength(11);
    const dashboardIconLink = screen.getByTitle('Dashboard');
    expect(dashboardIconLink.getAttribute('aria-current')).toBe('page');

    fireEvent.click(screen.getByTestId('admin_sidebar-AdminNavigationSidebar-control-001'));
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<AdminNavigationSidebar collapsed mobileOpen onToggle={onToggle} onMobileClose={onMobileClose} />);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onMobileClose).toHaveBeenCalledTimes(1);
  });

  it('appends translated LOCKED_SUFFIX to fully locked collapsed domain links', () => {
    const lockersGroup = ADMIN_NAVIGATION_GROUPS.find((g) => g.id === 'lockers');
    expect(lockersGroup).toBeDefined();
    const lockedHrefs = lockersGroup ? lockersGroup.submodules.map((s) => s.href) : [];

    render(<AdminNavigationSidebar collapsed lockedHrefs={lockedHrefs} />);
    const lockedLink = screen.getByTitle('Lockers (Locked)');
    expect(lockedLink.getAttribute('aria-label')).toBe('Lockers (Locked)');
    expect(lockedLink.getAttribute('data-locked')).toBe('true');
  });
});
