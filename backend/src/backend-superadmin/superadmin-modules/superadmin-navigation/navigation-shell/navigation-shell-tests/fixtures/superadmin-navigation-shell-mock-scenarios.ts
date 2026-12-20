// RESPONSIBILITY: 8-State Mock Catalog for standalone verification of navigation-shell (Rule 113).
import type { NavigationShellContextData } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';

export type NavShellMockScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export const NAV_SHELL_MOCK_CONTEXT: NavigationShellContextData = Object.freeze({
  actorId: '11111111-1111-4111-8111-111111111111',
  name: 'Platform Root',
  email: 'root@libraryos.example',
  role: 'SUPERADMIN',
  status: 'ACTIVE',
  density: 'comfortable',
  unreadAlertsCount: 1,
  alerts: Object.freeze([
    Object.freeze({
      id: '44444444-4444-4444-8444-444444444444',
      title: 'Backup Complete',
      description: 'Snapshot verified.',
      time: '2026-12-20T00:00:00.000Z',
      tone: 'success' as const,
      unread: true,
    }),
  ]),
});

export const NAV_SHELL_MOCK_SCENARIOS: Readonly<
  Record<NavShellMockScenarioState, { readonly statusCode: number; readonly errorCode: string | null; readonly data: NavigationShellContextData | null }>
> = Object.freeze({
  ACTIVE: Object.freeze({ statusCode: 200, errorCode: null, data: NAV_SHELL_MOCK_CONTEXT }),
  EMPTY: Object.freeze({ statusCode: 200, errorCode: null, data: { ...NAV_SHELL_MOCK_CONTEXT, unreadAlertsCount: 0, alerts: [] } }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID', data: null }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'NAVIGATION.SHELL.ALERT_NOT_FOUND', data: null }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'VALIDATION.DTO.FAILED', data: null }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'NAVIGATION.SHELL.PERSISTENCE_FAILED', data: null }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'NAVIGATION.SHELL.PERSISTENCE_FAILED', data: null }),
});
