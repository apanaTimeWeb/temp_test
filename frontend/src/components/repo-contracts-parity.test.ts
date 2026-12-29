// RESPONSIBILITY: Automated repo-wide Vitest invariant test verifying locale bundle parity and 1:1 FE-to-BE URL ownership.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const FRONTEND_SRC = path.resolve(import.meta.dirname, '..');
const BACKEND_SRC = path.resolve(FRONTEND_SRC, '../../backend/src');

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function hasNestedKey(obj: Record<string, unknown>, parts: string[]): boolean {
  let cur: unknown = obj;
  for (const p of parts) {
    if (!cur || typeof cur !== 'object' || !(p in cur)) return false;
    cur = (cur as Record<string, unknown>)[p];
  }
  return true;
}

function collectMissingLocaleKeys(
  node: Record<string, unknown>,
  merged: Record<string, unknown>,
  prefix = '',
  out: string[] = [],
): string[] {
  for (const [k, v] of Object.entries(node)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      collectMissingLocaleKeys(v as Record<string, unknown>, merged, full, out);
    } else if (!hasNestedKey(merged, full.split('.'))) {
      out.push(full);
    }
  }
  return out;
}

function collectBackendRoutes(): Set<string> {
  const constStrings = new Map<string, string>();
  const constArrays = new Map<string, string[]>();
  const tsFiles = walk(BACKEND_SRC).filter((f) => f.endsWith('.ts') && !f.includes('tests') && !f.includes('.spec.') && !f.includes('.test.'));

  for (const f of tsFiles) {
    const txt = fs.readFileSync(f, 'utf8');
    let m: RegExpExecArray | null;
    const flatRe = /(?:export\s+)?const\s+([A-Z0-9_]+)\s*(?::[^=]+)?=\s*['"`]([^'"`]+)['"`]/g;
    while ((m = flatRe.exec(txt)) !== null) constStrings.set(m[1], m[2]);

    const objRe = /(?:export\s+)?const\s+([A-Za-z0-9_]+)\s*(?::[^=]+)?=\s*\{([\s\S]*?)\}/g;
    while ((m = objRe.exec(txt)) !== null) {
      const objName = m[1];
      const propRe = /([A-Za-z0-9_]+)\s*:\s*['"`]([^'"`]+)['"`]/g;
      let pm: RegExpExecArray | null;
      while ((pm = propRe.exec(m[2])) !== null) constStrings.set(`${objName}.${pm[1]}`, pm[2]);
    }
  }

  for (const f of tsFiles) {
    const txt = fs.readFileSync(f, 'utf8');
    let m: RegExpExecArray | null;
    const tmplRe = /(?:export\s+)?const\s+([A-Z0-9_]+)\s*(?::[^=]+)?=\s*`([^`]+)`/g;
    while ((m = tmplRe.exec(txt)) !== null) {
      const val = m[2].replace(/\$\{([A-Za-z0-9_.]+)\}/g, (_, k) => constStrings.get(k) || '');
      if (val && !val.includes('${')) constStrings.set(m[1], val);
    }
    const arrRe = /(?:export\s+)?const\s+([A-Z0-9_]+)\s*(?::[^=]+)?=\s*\[([\s\S]*?)\]/g;
    while ((m = arrRe.exec(txt)) !== null) {
      const items: string[] = [];
      for (const part of m[2].split(',')) {
        const tM = part.match(/`([^`]*)`/);
        const sM = part.match(/['"`]([^'"`]*)['"`]/);
        if (tM) {
          const val = tM[1].replace(/\$\{([A-Za-z0-9_.]+)\}/g, (_, k) => constStrings.get(k) || '');
          if (val) items.push(val);
        } else if (sM) {
          items.push(sM[1]);
        } else {
          const clean = part.replace(/\s+/g, '').replace(/asconst$/i, '');
          const resolved = constStrings.get(clean);
          if (resolved) items.push(resolved);
        }
      }
      if (items.length) constArrays.set(m[1], items);
    }
  }

  const resolveExprList = (expr: string): string[] => {
    const clean = expr.replace(/\s+/g, '').replace(/asconst$/i, '');
    if (clean.startsWith('...')) return constArrays.get(clean.slice(3)) || [];
    const tM = expr.trim().match(/^`([^`]*)`$/);
    if (tM) {
      const v = tM[1].replace(/\$\{([A-Za-z0-9_.]+)\}/g, (_, k) => constStrings.get(k) || '');
      return v ? [v] : [];
    }
    const strM = expr.match(/['"`]([^'"`]*)['"`]/);
    if (strM) return [strM[1]];
    const v = constStrings.get(clean);
    return v ? [v] : [];
  };

  const routes = new Set<string>();
  const ctrlFiles = walk(BACKEND_SRC).filter((f) => f.endsWith('.controller.ts'));
  for (const f of ctrlFiles) {
    const txt = fs.readFileSync(f, 'utf8');
    const ctrlRe = /@Controller\s*\(\s*([\s\S]*?)\s*\)/g;
    let cm: RegExpExecArray | null;
    while ((cm = ctrlRe.exec(txt)) !== null) {
      const rawCtrl = cm[1].trim();
      const baseCandidates = rawCtrl.startsWith('[')
        ? rawCtrl.slice(1, -1).split(',').flatMap(resolveExprList)
        : resolveExprList(rawCtrl);
      if (baseCandidates.length === 0) continue;

      const subPaths: string[] = [];
      const methodRe = /@(Get|Post|Put|Patch|Delete)\s*\(([^)]*)\)/gs;
      let m: RegExpExecArray | null;
      while ((m = methodRe.exec(txt)) !== null) {
        const arg = m[2].trim();
        if (!arg) subPaths.push('');
        else {
          const list = resolveExprList(arg);
          subPaths.push(...(list.length ? list : ['']));
        }
      }
      if (subPaths.length === 0) subPaths.push('');

      for (const bRaw of baseCandidates) {
        const base = '/' + bRaw.replace(/^\/+|\/+$/g, '');
        for (const sRaw of subPaths) {
          const sub = sRaw ? '/' + sRaw.replace(/^\/+|\/+$/g, '') : '';
          routes.add((base + sub).replace(/:[a-zA-Z0-9_]+/g, ':param').replace(/\/+/g, '/'));
        }
      }
    }
  }
  return routes;
}

describe('Repo-wide contract parity', () => {
  it('syncs every module EN and HI locale key into runtime merged locale bundles', () => {
    const portals = [
      ['superadmin', path.join(FRONTEND_SRC, 'app/frontend_superadmin'), path.join(FRONTEND_SRC, 'lib/locales/superadmin_merged')],
      ['admin', path.join(FRONTEND_SRC, 'app/frontend_admin'), path.join(FRONTEND_SRC, 'lib/locales/admin_merged')],
      ['manager', path.join(FRONTEND_SRC, 'app/frontend_manager'), path.join(FRONTEND_SRC, 'lib/locales/manager_merged')],
    ] as const;

    const missing: Array<{ portal: string; lang: string; file: string; key: string }> = [];
    for (const lang of ['en', 'hi'] as const) {
      for (const [portal, dir, mergedPrefix] of portals) {
        const merged = JSON.parse(fs.readFileSync(`${mergedPrefix}_${lang}.json`, 'utf8')) as Record<string, unknown>;
        const files = walk(dir).filter((f) => f.endsWith(`_${lang}.json`) && !f.includes(`${path.sep}mocks${path.sep}`));
        for (const file of files) {
          const mod = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
          for (const key of collectMissingLocaleKeys(mod, merged)) {
            missing.push({ portal, lang, file: path.relative(FRONTEND_SRC, file), key });
          }
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('keeps url_config API endpoints within owning portal boundaries and backed by NestJS controllers', () => {
    const beRoutes = collectBackendRoutes();
    // Known composable base-detail helper (`DETAIL` extended by caller with `/revoke`) and unused legacy helper slots:
    const allowedComposablePrefixes = new Set([
      '/api/v1/admin/members/blacklist/:param',
      '/api/v1/manager/attendance/monthly-history/:param',
    ]);

    const urlConfigs = walk(path.join(FRONTEND_SRC, 'app')).filter((f) => f.endsWith('.url_config.ts'));
    const portalViolations: Array<{ file: string; api: string }> = [];
    const missingRoutes: Array<{ file: string; api: string }> = [];

    for (const file of urlConfigs) {
      const rel = path.relative(FRONTEND_SRC, file).replace(/\\/g, '/');
      const txt = fs.readFileSync(file, 'utf8');
      const apiRe = /['"`](\/api\/[^'"`\s]+)['"`]/g;
      let m: RegExpExecArray | null;
      while ((m = apiRe.exec(txt)) !== null) {
        const raw = m[1];
        if (raw.endsWith('/') || raw.endsWith('=')) continue;
        const rawNorm = raw
          .split('?')[0]
          .replace(/\$\{encodeURIComponent\([^)]+\)\}/g, ':param')
          .replace(/\$\{[^}]+\}/g, ':param')
          .replace(/\/:[a-zA-Z0-9_]+/g, '/:param')
          .replace(/\/+/g, '/')
          .replace(/\/+$/, '');
        // Next.js rewrites /api/auth/:path* -> backend /auth/:path*
        const norm = rawNorm.startsWith('/api/auth/') ? rawNorm.replace(/^\/api\/auth\//, '/auth/') : rawNorm;

        if (rel.startsWith('app/frontend_manager/') && (norm.startsWith('/api/v1/admin/') || norm.startsWith('/api/v1/superadmin/'))) {
          portalViolations.push({ file: rel, api: norm });
        }
        if (rel.startsWith('app/frontend_admin/') && (norm.startsWith('/api/v1/manager/') || norm.startsWith('/api/v1/superadmin/'))) {
          portalViolations.push({ file: rel, api: norm });
        }
        if (rel.startsWith('app/frontend_superadmin/') && (norm.startsWith('/api/v1/admin/') || norm.startsWith('/api/v1/manager/'))) {
          portalViolations.push({ file: rel, api: norm });
        }

        if (!beRoutes.has(norm) && !allowedComposablePrefixes.has(norm)) {
          missingRoutes.push({ file: rel, api: norm });
        }
      }
    }

    expect(portalViolations).toEqual([]);
    expect(missingRoutes).toEqual([]);
  });
});
