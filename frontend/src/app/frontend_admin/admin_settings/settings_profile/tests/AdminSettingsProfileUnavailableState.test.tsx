import AdminSettingsProfileMain from '@/app/frontend_admin/admin_settings/settings_profile/page';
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

vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock('@/lib/runtimeFeatures', () => ({ isFrontendDemoModeEnabled: () => false }));

describe('AdminSettingsProfileMain in live non-demo mode', () => {
  afterEach(() => vi.restoreAllMocks());

  it('does not leak demo profile fixtures or fabricated labels in non-demo mode', () => {
    renderWithQueryClient(<AdminSettingsProfileMain />);
    expect(screen.getByRole('heading', { name: '—' })).toBeTruthy();
    expect(screen.queryByText('Verified Administrator')).toBeNull();
    expect(screen.queryByText('admin@smartlibrary.example')).toBeNull();
  });

  it('switches to the sessions tab when navigation-sessions is clicked', () => {
    renderWithQueryClient(<AdminSettingsProfileMain />);
    fireEvent.click(screen.getByTestId('admin_profile-AdminProfilePage-navigation-sessions'));
    expect(screen.getByText('ADMIN_PROFILE.SESSIONS_TITLE')).toBeTruthy();
  });
});
