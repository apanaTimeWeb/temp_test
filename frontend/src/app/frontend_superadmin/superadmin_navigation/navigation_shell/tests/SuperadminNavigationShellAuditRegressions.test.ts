import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_navigation/navigation_shell',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_navigation/navigation_shell audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local envelope helper, and file-size budgets', () => {
    const urlConfig = read('config/superadmin_navigation_shell.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_NAVIGATION_SHELL_ROUTES',
      'SUPERADMIN_NAVIGATION_SHELL_API',
    ]);

    const api = read('api/superadmin_navigation_shell.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).not.toContain('apiFetch<ApiResponse<');
    expect(api).not.toContain('res.message');
    expect(api).toContain('extractShellObject');
    expect(read('components/SuperadminNavigationShellCommandPalette.tsx')).not.toMatch(/(?<!text-)\btext-secondary\b/);

    expect(read('components/SuperadminNavigationShellHeader.tsx').split(/\r?\n/).length).toBeLessThanOrEqual(300);
    expect(read('hooks/useSuperadminNavigationShellState.ts').split(/\r?\n/).length).toBeLessThanOrEqual(150);
    expect(read('hooks/useSuperadminNavigationShellContext.ts').split(/\r?\n/).length).toBeLessThanOrEqual(150);
  });

  it('enforces motion safety, overlay layering hygiene, TanStack Query scoping, and logout cache clear', () => {
    const dropdown = read('components/SuperadminNavigationShellAlertsDropdown.tsx');
    expect(dropdown).toContain('motion-safe:animate-spin');

    const signout = read('components/SuperadminNavigationShellSignoutModal.tsx');
    expect(signout).not.toContain('z-[99999]');
    expect(signout).toContain('z-30');
    expect(signout).toContain('bg-overlay ');

    const header = read('components/SuperadminNavigationShellHeader.tsx');
    expect(header).toContain('queryClient.clear()');

    const contextHook = read('hooks/useSuperadminNavigationShellContext.ts');
    expect(contextHook).not.toContain('err.message');
    expect(contextHook).toContain('useQuery(');
    expect(contextHook).toContain('scopedContext');
    expect(contextHook).toContain('prefIntentRef');
    expect(contextHook).toContain('readAllIntentRef');
  });

  it('prevents fake mark-all toast, rolls back failed density saves, and enforces keyboard/modal a11y', () => {
    const header = read('components/SuperadminNavigationShellHeader.tsx');
    expect(header).toContain('const ok = await onMarkAllAlertsRead()');
    expect(header).not.toContain('DEFAULT_SYSTEM_ALERTS');

    const contextHook = read('hooks/useSuperadminNavigationShellContext.ts');
    expect(contextHook).toContain('vars.prevDensity');
    expect(contextHook).toContain('Failed to save display density preference.');

    const dropdown = read('components/SuperadminNavigationShellAlertsDropdown.tsx');
    expect(dropdown).toContain('role="button"');
    expect(dropdown).toContain('tabIndex={0}');
    expect(dropdown).toContain('onKeyDown=');

    const signout = read('components/SuperadminNavigationShellSignoutModal.tsx');
    expect(signout).toContain("document.body.style.overflow = 'hidden'");
    expect(signout).not.toContain('role="dialog"');
    expect(signout).toContain('role="alertdialog"');
    expect(signout).toContain('min-h-11');

    const palette = read('components/SuperadminNavigationShellCommandPalette.tsx');
    expect(palette).toContain('id="superadmin-command-palette-search"');
    expect(palette).toContain('name="command_palette_search"');
  });
});
