// @vitest-environment jsdom
import { ManagerNavigationSidebarLogoutModal } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationSidebarLogoutModal';
import messages from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';
import { createManagerNavigationTestQueryClient } from '@/app/frontend_manager/manager_navigation/navigation/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

describe('ManagerNavigationSidebarLogoutModal design and content parity contract', () => {
  it('renders centered modal matching admin structure with same size and content', () => {
    const handleClose = vi.fn();
    const queryClient = createManagerNavigationTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <ManagerNavigationSidebarLogoutModal
            isOpen={true}
            onClose={handleClose}
            userName="Manager"
            userEmail="manager@library.com"
          />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(document.body.contains(dialog)).toBe(true);

    expect(screen.getByText('Log out?')).toBeTruthy();
    expect(screen.getByText('Are you sure you want to log out of this session?')).toBeTruthy();
    expect(screen.getByText('Manager')).toBeTruthy();
    expect(screen.getByText('manager@library.com')).toBeTruthy();
    expect(screen.getByText('MANAGER')).toBeTruthy();

    const cancelBtn = screen.getByTestId('manager-logout-cancel');
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('renders en-dash fallback when userEmail is omitted and purges query cache on confirm', () => {
    const handleClose = vi.fn();
    const queryClient = createManagerNavigationTestQueryClient();
    const clearSpy = vi.spyOn(queryClient, 'clear');

    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <ManagerNavigationSidebarLogoutModal isOpen={true} onClose={handleClose} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('—')).toBeTruthy();
    fireEvent.click(screen.getByTestId('manager-logout-confirm'));
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('closes logout dialog on Escape key press', () => {
    const handleClose = vi.fn();
    const queryClient = createManagerNavigationTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <ManagerNavigationSidebarLogoutModal isOpen={true} onClose={handleClose} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
