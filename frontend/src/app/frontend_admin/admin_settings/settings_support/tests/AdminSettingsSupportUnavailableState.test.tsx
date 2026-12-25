import AdminSettingsSupportMain from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSyncExternalStore, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const navState = {
  search: '',
  listeners: new Set<() => void>(),
  setSearch(next: string) {
    this.search = next;
    for (const listener of this.listeners) listener();
  },
};

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/admin_settings/settings_support',
  useSearchParams: () => {
    const search = useSyncExternalStore(
      (cb) => {
        navState.listeners.add(cb);
        return () => navState.listeners.delete(cb);
      },
      () => navState.search,
      () => navState.search,
    );
    return new URLSearchParams(search);
  },
  useRouter: () => ({
    push: (href: string) => {
      const qIdx = href.indexOf('?');
      navState.setSearch(qIdx >= 0 ? href.slice(qIdx + 1) : '');
    },
    replace: (href: string) => {
      const qIdx = href.indexOf('?');
      navState.setSearch(qIdx >= 0 ? href.slice(qIdx + 1) : '');
    },
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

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
  afterEach(() => {
    navState.setSearch('');
    vi.restoreAllMocks();
  });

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
