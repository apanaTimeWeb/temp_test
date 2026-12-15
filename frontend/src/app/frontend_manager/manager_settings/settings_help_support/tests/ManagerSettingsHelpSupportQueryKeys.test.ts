import { describe, expect, it } from 'vitest';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '../api/manager_settings_help_support.query_keys';

describe('MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.all).toEqual([
      'manager',
      'settings',
      'settings_help_support',
    ]);
    expect(MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.tickets('lib_707')).toEqual([
      'manager',
      'settings',
      'settings_help_support',
      'tickets',
      'lib_707',
    ]);
    expect(MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.announcements(undefined)).toEqual([
      'manager',
      'settings',
      'settings_help_support',
      'announcements',
      'active',
    ]);
    expect(MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.systemStatus('lib_707')).toEqual([
      'manager',
      'settings',
      'settings_help_support',
      'system_status',
      'lib_707',
    ]);
  });
});
