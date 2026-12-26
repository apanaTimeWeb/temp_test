import AdminCommunicationNoticesPage from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesPage';
import { AdminBranchProvider } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { fireEvent,render,screen } from '@testing-library/react';
import { beforeEach,describe,expect,it,vi } from 'vitest';

const mockNoticesStore: Array<{
  id: string;
  title: string;
  message: string;
  createdAt: string;
  validTill: string;
  branchName?: string | null;
  channels?: string[] | null;
  priority?: string;
}> = [];

vi.mock('@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api', () => ({
  fetchAdminCommunicationNotices: vi.fn(async () => [...mockNoticesStore]),
  createAdminCommunicationNotice: vi.fn(async (body: {
    branchId?: string;
    audienceScope?: string;
    title: string;
    message: string;
    validTill: string;
    priority?: string;
    channels?: string[];
  }) => {
    const created = {
      id: `NOTICE-${Date.now()}`,
      branchId: body.audienceScope === 'ALL_BRANCHES' ? null : (body.branchId ?? null),
      audienceScope: body.audienceScope ?? 'SINGLE_BRANCH',
      createdByName: 'Satyam Gupta',
      title: body.title,
      message: body.message,
      createdAt: new Date().toISOString(),
      validTill: body.validTill,
      branchName: body.audienceScope === 'ALL_BRANCHES' ? 'All Branches' : 'Downtown Central',
      channels: body.channels ?? ['WHATSAPP'],
      priority: body.priority ?? 'STANDARD',
    };
    mockNoticesStore.unshift(created);
    return { success: true, data: created };
  }),
  deleteAdminCommunicationNotice: vi.fn(async () => ({ success: true, data: null })),
  updateAdminCommunicationNotice: vi.fn(async (_id: string, body: Record<string, unknown>) => ({ success: true, data: body })),
  broadcastAdminCommunicationNotice: vi.fn(async (id: string) => ({
    success: true,
    data: { id, title: 'Emergency', recipientCount: 12, channels: ['WHATSAPP'], broadcastedAt: new Date().toISOString() },
  })),
}));

vi.mock('@/app/frontend_admin/lib/adminBranchContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/frontend_admin/lib/adminBranchContext')>();
  return {
    ...actual,
    useAdminBranch: () => ({
      branches: [{ id: 'br-1', name: 'Downtown Central' }],
      selectedBranch: { id: 'br-1', name: 'Downtown Central' },
      selectedBranchId: 'br-1',
      isAllBranches: true,
      setSelectedBranchId: vi.fn(),
    }),
  };
});

// Mock next-intl translations backed by real EN catalog keys
import enCatalog from '@/app/frontend_admin/admin_communication/communication_notices/locales/admin_communication_notices_en.json';
const REAL_EN = enCatalog.ADMIN_COMMUNICATION as Record<string, unknown>;
const REAL_LABEL_KEYS = new Set([
  'NOTICE_CHANNEL_IN_APP_LABEL', 'NOTICE_CHANNEL_IN_APP_ARIA', 'NOTICE_CHANNEL_PUSH_LABEL', 'NOTICE_CHANNEL_PUSH_ARIA',
  'NOTICE_CHANNEL_WA_LABEL', 'NOTICE_CHANNEL_WA_ARIA', 'NOTICE_CHANNEL_EMAIL_LABEL', 'NOTICE_CHANNEL_EMAIL_ARIA',
  'NOTICE_CHANNEL_SMS_LABEL', 'NOTICE_CHANNEL_SMS_ARIA', 'NOTICE_EMERGENCY_BANNER_BADGE', 'NOTICE_EMERGENCY_BANNER_SCOPE',
  'NOTICE_EMERGENCY_BROADCASTING', 'NOTICE_EMERGENCY_REBROADCAST', 'NOTICE_BADGE_EMERGENCY', 'NOTICE_ALL_BRANCHES',
]);
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) => {
    if (key === 'NOTICE_DEMO_CREATED') return `Notice created: ${values?.title}`;
    if (key === 'NOTICE_STATUS_ACTIVE') return 'Active';
    const raw = REAL_EN[key];
    if (REAL_LABEL_KEYS.has(key) && typeof raw === 'string') {
      return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(values?.[k] ?? ''));
    }
    return key;
  },
  useLocale: () => 'en',
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/admin/admin_communication/communication_notices',
  useSearchParams: () => new URLSearchParams(),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminBranchProvider>
        {ui}
      </AdminBranchProvider>
    </QueryClientProvider>
  );
}

describe('AdminCommunicationNotices Emergency Broadcast & Network-Wide Alerts Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNoticesStore.length = 0;
  });

  it('renders the Emergency Broadcast action button in the notices control bar', () => {
    renderWithProviders(<AdminCommunicationNoticesPage />);

    const emergencyBtn = screen.getByTestId('admin_communication-emergency-broadcast-btn');
    expect(emergencyBtn).toBeTruthy();
    expect(emergencyBtn.textContent).toContain('NOTICE_EMERGENCY_BROADCAST_BTN');
  });

  it('opens modal in emergency mode with quick presets for weather, holiday, and power outages', () => {
    renderWithProviders(<AdminCommunicationNoticesPage />);

    // Click emergency broadcast button
    const emergencyBtn = screen.getByTestId('admin_communication-emergency-broadcast-btn');
    fireEvent.click(emergencyBtn);

    // Modal should open with Emergency Broadcast title
    expect(screen.getByText(/NOTICE_EMERGENCY_DIALOG_TITLE/i)).toBeTruthy();
    expect(screen.getByText(/NOTICE_QUICK_PRESETS_TITLE/i)).toBeTruthy();

    // Verify preset buttons exist
    expect(screen.getByText(/NOTICE_PRESET_WEATHER_LABEL/i)).toBeTruthy();
    expect(screen.getByText(/NOTICE_PRESET_HOLIDAY_LABEL/i)).toBeTruthy();
    expect(screen.getByText(/NOTICE_PRESET_POWER_LABEL/i)).toBeTruthy();
    expect(screen.getByText(/NOTICE_PRESET_SECURITY_LABEL/i)).toBeTruthy();

    // Verify multi-channel checkboxes are present
    expect(screen.getByLabelText('WhatsApp Broadcast')).toBeTruthy();
    expect(screen.getByLabelText('Email Broadcast')).toBeTruthy();
    expect(screen.getByLabelText('SMS Flash Alert')).toBeTruthy();
  });

  it('applies Holiday Off preset and broadcasts across All Branches via multi-channel blast', async () => {
    renderWithProviders(<AdminCommunicationNoticesPage />);

    // Open emergency modal
    const emergencyBtn = screen.getByTestId('admin_communication-emergency-broadcast-btn');
    fireEvent.click(emergencyBtn);

    // Click Holiday Off preset
    const holidayPresetBtn = screen.getByText(/NOTICE_PRESET_HOLIDAY_LABEL/i).closest('button');
    expect(holidayPresetBtn).toBeTruthy();
    fireEvent.click(holidayPresetBtn!);

    // Title and message should be autofilled
    const titleInput = screen.getByPlaceholderText('NOTICE_TITLE_PLACEHOLDER') as HTMLInputElement;
    expect(titleInput.value).toContain('Library Network Closed for Scheduled Holiday');

    // Target branch should be All Branches
    const branchSelect = screen.getByLabelText(/NOTICE_TARGET_BRANCH_LABEL/i);
    expect(branchSelect.textContent).toContain('NOTICE_TARGET_BRANCH_ALL_OPTION');

    // Submit emergency broadcast
    const submitBtn = screen.getByTestId('admin_communication-page-control-007');
    fireEvent.click(submitBtn);

    // Verify the emergency notice appears in the table with EMERGENCY badge
    const emergencyBadges = await screen.findAllByText(/EMERGENCY/i);
    expect(emergencyBadges.length).toBeGreaterThan(0);

    const { createAdminCommunicationNotice } = await import(
      '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api'
    );
    expect(createAdminCommunicationNotice).toHaveBeenCalledWith(
      expect.objectContaining({ audienceScope: 'ALL_BRANCHES' }),
      expect.any(String),
    );
    const callArg = vi.mocked(createAdminCommunicationNotice).mock.calls[0]?.[0];
    expect(callArg?.branchId).toBeUndefined();

    // Verify Active Emergency Alert banner appears at top of page
    expect(screen.getByText(/Network-Wide Emergency Alert Active/i)).toBeTruthy();
    expect(screen.getByText('Re-Broadcast Blast')).toBeTruthy();
  });

  it('AD-U31-B12: disables Re-Broadcast Blast button with aria-busy while mutating', async () => {
    const { AdminCommunicationNoticesEmergencyBanner } = await import(
      '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesEmergencyBanner'
    );
    const onRebroadcast = vi.fn();
    render(
      <AdminCommunicationNoticesEmergencyBanner
        title="Storm Alert"
        message="Closed today"
        isMutating={true}
        onRebroadcast={onRebroadcast}
      />,
    );
    const btn = screen.getByRole('button', { name: /Broadcasting/i }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(btn);
    expect(onRebroadcast).not.toHaveBeenCalled();
  });
});
