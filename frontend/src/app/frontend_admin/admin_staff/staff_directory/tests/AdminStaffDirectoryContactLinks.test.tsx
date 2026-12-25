import { AdminStaffDirectoryManagerTable } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryManagerTable';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState', () => ({
  useAdminApplicationInfrastructureUrlQueryState: <T,>(_key: string, initialValue: T) => [initialValue, vi.fn()] as const,
}));

describe('AD-U28-B19 AdminStaffDirectoryManagerTable contact privacy markers', () => {
  const manager: AdminStaffDirectoryManager = {
    id: 'MGR-901',
    name: 'Priya Nair',
    username: 'priya.nair',
    role: 'Branch Manager',
    email: 'priya.nair@smartlibrary.test',
    phone: '+44 7911 123456',
    branch: 'Westside Campus',
    status: 'Active',
    lastActive: 'Today',
  };

  it('masks visible contact text and marks direct E.164/RFC-safe contact links with data-pii-link="contact"', () => {
    const { container } = render(
      <AdminStaffDirectoryManagerTable
        managers={[manager]}
        onSelectManager={vi.fn()}
      />,
    );

    expect(screen.queryByText('priya.nair@smartlibrary.test')).toBeNull();
    expect(screen.queryByText('+44 7911 123456')).toBeNull();
    expect(screen.getAllByText(/p\*{5}r@smartlibrary\.test/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/79\*{4}3456/).length).toBeGreaterThan(0);

    const piiLinks = container.querySelectorAll('a[data-pii-link="contact"]');
    expect(piiLinks).toHaveLength(4);
    for (const link of Array.from(piiLinks)) {
      const href = link.getAttribute('href') ?? '';
      expect(href.startsWith('https://wa.me/447911123456?text=') || href.startsWith('mailto:priya.nair%40smartlibrary.test?subject=')).toBe(true);
      if (href.startsWith('https://')) {
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
        expect(link.getAttribute('target')).toBe('_blank');
      }
    }
  });
});
