import en from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_en.json';
import hi from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_hi.json';
import { ADMIN_NAVIGATION_GROUPS, ADMIN_SIDEBAR_NAV } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function extractLeafKeys(rawJson: string): string[] {
  const keys: string[] = [];
  for (const match of rawJson.matchAll(/^\s{4}"([A-Z0-9_]+)"\s*:/gm)) {
    keys.push(match[1]);
  }
  return keys;
}

describe('admin navigation locale ownership', () => {
  it('uses a module-owned namespace and keeps English/Hindi keys aligned', () => {
    expect(en).toHaveProperty('ADMIN_NAVIGATION');
    expect(hi).toHaveProperty('ADMIN_NAVIGATION');
    expect(en).not.toHaveProperty('ADMIN_SHELL');
    expect(hi).not.toHaveProperty('ADMIN_SHELL');
    expect(Object.keys(en.ADMIN_NAVIGATION).sort()).toEqual(Object.keys(hi.ADMIN_NAVIGATION).sort());
  });

  it('has zero duplicate JSON keys and covers all group and submodule labelKeys in en and hi', () => {
    const enRaw = readFileSync(
      resolve(__dirname, '../locales/admin_navigation_sidebar_en.json'),
      'utf8',
    );
    const hiRaw = readFileSync(
      resolve(__dirname, '../locales/admin_navigation_sidebar_hi.json'),
      'utf8',
    );
    const enKeys = extractLeafKeys(enRaw);
    const hiKeys = extractLeafKeys(hiRaw);
    expect(new Set(enKeys).size).toBe(enKeys.length);
    expect(new Set(hiKeys).size).toBe(hiKeys.length);

    const requiredKeys = [
      'FEATURE_UPGRADE_BADGE',
      'LOCKED_SUFFIX',
      ...ADMIN_SIDEBAR_NAV.map((item) => ('labelKey' in item && item.labelKey ? item.labelKey : '')).filter(Boolean),
      ...ADMIN_NAVIGATION_GROUPS.flatMap((group) => [group.labelKey, ...group.submodules.map((sub) => sub.labelKey)]),
    ];
    for (const key of requiredKeys) {
      expect(en.ADMIN_NAVIGATION).toHaveProperty(key);
      expect(hi.ADMIN_NAVIGATION).toHaveProperty(key);
    }
    expect(en.ADMIN_NAVIGATION.LOCKED_SUFFIX).toBe('Locked');
    expect(hi.ADMIN_NAVIGATION.LOCKED_SUFFIX).toBe('लॉक');
  });
});
