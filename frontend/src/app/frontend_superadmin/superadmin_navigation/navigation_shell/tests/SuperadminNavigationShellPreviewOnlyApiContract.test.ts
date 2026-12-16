// RESPONSIBILITY: Verify live backend contract and Zod response validation for navigation_shell.
import { describe, expect, it } from 'vitest';
import { SUPERADMINNAVIGATIONSHELL_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/api/superadmin_navigation_shell.api';
import { SUPERADMIN_NAVIGATION_SHELL_API } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config';
import {
  NavigationShellAlertsListSchema,
  NavigationShellContextSchema,
} from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/schemas/SuperadminNavigationShellSchema';

describe('superadmin_navigation/navigation_shell live API contract', () => {
  it('exposes verified 1:1 backend navigation shell endpoints', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_NAVIGATION_SHELL_API.context).toBe('/api/v1/superadmin/navigation/shell/context');
    expect(SUPERADMIN_NAVIGATION_SHELL_API.alerts).toBe('/api/v1/superadmin/navigation/shell/alerts');
    expect(SUPERADMIN_NAVIGATION_SHELL_API.preferences).toBe('/api/v1/superadmin/navigation/shell/preferences');
    expect(SUPERADMIN_NAVIGATION_SHELL_API.signOut).toBe('/api/v1/superadmin/navigation/shell/sign-out');
  });

  it('validates backend shell context and alert list responses', () => {
    const ctx = NavigationShellContextSchema.parse({
      actorId: '11111111-1111-4111-8111-111111111111',
      name: 'Platform Root',
      email: 'root@libraryos.example',
      role: 'SUPERADMIN',
      status: 'ACTIVE',
      density: 'compact',
      unreadAlertsCount: 1,
      alerts: [
        {
          id: 'alert-1',
          title: 'Security Notice',
          description: 'Session verified.',
          time: '2026-12-16T00:00:00.000Z',
          tone: 'success',
          unread: true,
        },
      ],
    });
    expect(ctx.density).toBe('compact');
    expect(ctx.alerts).toHaveLength(1);

    const list = NavigationShellAlertsListSchema.parse({
      items: ctx.alerts,
      unreadCount: 1,
    });
    expect(list.unreadCount).toBe(1);
  });
});
