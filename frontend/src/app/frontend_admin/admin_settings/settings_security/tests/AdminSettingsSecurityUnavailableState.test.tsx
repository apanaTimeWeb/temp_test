import AdminSettingsSecurityMain from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

function renderWithQueryClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/admin/admin_settings/settings_security',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock('@/lib/runtimeFeatures', () => ({ isFrontendDemoModeEnabled: () => false }));

describe('AdminSettingsSecurityMain in live non-demo mode', () => {
  afterEach(() => vi.clearAllMocks());

  it('renders live active sessions view and does not render synthetic demo identities', () => {
    renderWithQueryClient(<AdminSettingsSecurityMain />);
    expect(screen.getByRole('heading', { name: 'ADMIN_SECURITY.ACTIVE_SESSIONS_TITLE' })).toBeTruthy();
    expect(screen.queryByText('manager.one@example.invalid')).toBeNull();
    expect(screen.queryByText('192.0.2.10')).toBeNull();
  });

  it('keeps navigation responsive and syncs selected tab to URL search params', () => {
    renderWithQueryClient(<AdminSettingsSecurityMain />);
    fireEvent.click(screen.getByTestId('admin_security-AdminSecurityNavigation-tab-events'));
    expect(pushMock).toHaveBeenCalledWith('/admin/admin_settings/settings_security?view=events', { scroll: false });
  });
});
