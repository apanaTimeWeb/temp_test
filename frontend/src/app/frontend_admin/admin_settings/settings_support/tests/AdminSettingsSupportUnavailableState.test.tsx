import AdminSettingsSupportMain from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
vi.mock('@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api', () => ({
  fetchAdminSupportTickets: vi.fn(async () => ({ success: true, data: [] })),
  fetchAdminSupportTicketDetail: vi.fn(async () => ({ success: true, data: null })),
  createAdminSupportTicket: vi.fn(async () => ({ success: true, data: { id: 'T1' } })),
  fetchAdminSupportAnnouncements: vi.fn(async () => ({
    success: true,
    data: [
      {
        id: 'ann-1',
        title: 'Scheduled Billing Maintenance',
        message: 'Automatic backup maintenance completed cleanly.',
        priority: 'STANDARD',
        category: 'Operational Bulletin',
        publishedAt: '2026-12-10T09:00:00.000Z',
        validTill: null,
      },
    ],
  })),
}));

describe('AdminSettingsSupportMain live tickets and announcements', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders the live tickets panel without demo mock data', () => {
    renderWithQueryClient(<AdminSettingsSupportMain />);
    expect(screen.getByRole('heading', { name: 'ADMIN_SUPPORT.TICKETS_TITLE' })).toBeTruthy();
  });

  it('loads and renders live platform announcements on the announcements tab', async () => {
    renderWithQueryClient(<AdminSettingsSupportMain />);
    fireEvent.click(screen.getByTestId('admin_support-AdminSettingsSupportMain-navigation-announcements'));
    await waitFor(() => {
      expect(screen.getByText('Scheduled Billing Maintenance')).toBeTruthy();
    });
  });
});
