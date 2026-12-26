import { buildAdminCommunicationNoticeColumns } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesColumns';
import { AdminCommunicationNoticesMobileCards } from '@/app/frontend_admin/admin_communication/communication_notices/components/AdminCommunicationNoticesMobileCards';
import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string | number>) => {
    if (key === 'NOTICE_PINNED_BADGE') return 'Pinned';
    if (key === 'NOTICE_READ_COUNT_LABEL') return `${values?.count ?? 0} read`;
    return key;
  },
}));

const baseNotice: Notice = {
  id: 'n-100',
  title: 'Holiday Advisory',
  message: 'Branches remain closed on Sunday.',
  validTill: '2099-12-31',
  postedBy: 'Admin',
  postedDate: '2026-12-25',
  status: 'Active',
};

describe('AD-U31-B25 Notice Pinned badge and readCount rendering', () => {
  const translate = (key: string, values?: Record<string, string | number | Date>) => {
    if (key === 'NOTICE_PINNED_BADGE') return 'Pinned';
    if (key === 'NOTICE_READ_COUNT_LABEL') return `${String(values?.count ?? 0)} read`;
    return key;
  };

  it('renders Pinned and readCount badges on mobile cards only when present and positive', () => {
    render(
      <AdminCommunicationNoticesMobileCards
        notices={[
          { ...baseNotice, id: 'n-pinned', isPinned: true, readCount: 9 },
          { ...baseNotice, id: 'n-zero', isPinned: false, readCount: 0 },
          { ...baseNotice, id: 'n-absent' },
        ]}
        onEdit={vi.fn()}
        onBroadcast={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByTestId('admin_communication-notice-mobile-pinned-n-pinned').textContent).toContain('Pinned');
    expect(screen.getByTestId('admin_communication-notice-mobile-read-count-n-pinned').textContent).toContain('9 read');
    expect(screen.queryByTestId('admin_communication-notice-mobile-pinned-n-zero')).toBeNull();
    expect(screen.queryByTestId('admin_communication-notice-mobile-read-count-n-zero')).toBeNull();
    expect(screen.queryByTestId('admin_communication-notice-mobile-pinned-n-absent')).toBeNull();
    expect(screen.queryByTestId('admin_communication-notice-mobile-read-count-n-absent')).toBeNull();
  });

  it('renders Pinned and readCount badges in desktop table title column cellRenderer', () => {
    const columns = buildAdminCommunicationNoticeColumns({
      t: translate,
      onEdit: vi.fn(),
      onBroadcast: vi.fn(),
      onDelete: vi.fn(),
    });
    const titleColumn = columns.find((col) => col.field === 'title');
    expect(titleColumn?.cellRenderer).toBeDefined();

    const pinnedNode = titleColumn!.cellRenderer!({
      data: { ...baseNotice, id: 'n-col-1', isPinned: true, readCount: 12 },
      value: baseNotice.title,
    } as Parameters<NonNullable<NonNullable<typeof titleColumn>['cellRenderer']>>[0]);
    const plainNode = titleColumn!.cellRenderer!({
      data: { ...baseNotice, id: 'n-col-2' },
      value: baseNotice.title,
    } as Parameters<NonNullable<NonNullable<typeof titleColumn>['cellRenderer']>>[0]);

    const { unmount } = render(<>{pinnedNode}</>);
    expect(screen.getByTestId('admin_communication-notice-pinned-n-col-1').textContent).toContain('Pinned');
    expect(screen.getByTestId('admin_communication-notice-read-count-n-col-1').textContent).toContain('12 read');
    unmount();

    render(<>{plainNode}</>);
    expect(screen.queryByTestId('admin_communication-notice-pinned-n-col-2')).toBeNull();
    expect(screen.queryByTestId('admin_communication-notice-read-count-n-col-2')).toBeNull();
  });
});
