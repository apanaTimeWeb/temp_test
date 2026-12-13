import AdminSettingsSupportMain from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent,render,screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach,describe,expect,it,vi } from 'vitest';

function renderWithQueryClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock('@/lib/runtimeFeatures', () => ({ isFrontendDemoModeEnabled: () => false }));

describe('AdminSettingsSupportMain without a support API contract', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders the live tickets panel without demo mock data when demo mode is disabled', () => {
    renderWithQueryClient(<AdminSettingsSupportMain />);
    expect(screen.getByRole('heading', { name: 'ADMIN_SUPPORT.TICKETS_TITLE' })).toBeTruthy();
  });

  it('shows explicit terminal states for unavailable announcement feeds', () => {
    renderWithQueryClient(<AdminSettingsSupportMain />);
    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-navigation-announcements'));
    expect(screen.getByRole('heading', { name: 'ADMIN_SUPPORT.UNAVAILABLE_ANNOUNCEMENTS_TITLE' })).toBeTruthy();
  });
});
