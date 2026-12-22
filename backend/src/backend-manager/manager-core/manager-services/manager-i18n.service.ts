// RESPONSIBILITY: Runtime i18n locale message resolver flattening nested en/hi JSON bundles with interpolation (Rule 107).
// FLOW: controller/service callers -> ManagerI18nService -> resolved localized string

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, normalize } from 'node:path';

import { Injectable } from '@nestjs/common';

function flattenLocaleObject(
  input: Record<string, unknown>,
  target: Record<string, string>,
  prefix = '',
): void {
  for (const [key, value] of Object.entries(input)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      target[fullKey] = value;
      if (!(key in target)) target[key] = value;
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenLocaleObject(value as Record<string, unknown>, target, fullKey);
    }
  }
}

function interpolateTemplate(template: string, params?: Readonly<Record<string, string | number>>): string {
  if (!params) return template;
  return template.replaceAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, token: string) =>
    token in params ? String(params[token]) : `{{${token}}}`,
  );
}

/**
 * Loads and caches module-co-located `en`/`hi` locale JSON dictionaries,
 * flattening nested `{ errors: { module: { "KEY": "Msg" } } }` wrappers cleanly.
 */
@Injectable()
export class ManagerI18nService {
  private readonly cache = new Map<string, Record<string, string>>();

  translate(
    localeDir: string,
    locale: 'en' | 'hi',
    key: string,
    fallback?: string,
    params?: Readonly<Record<string, string | number>>,
  ): string {
    if (!localeDir || localeDir.includes('\0')) {
      return interpolateTemplate(fallback ?? key, params);
    }
    const safeLocale = locale === 'hi' ? 'hi' : 'en';
    const normalizedDir = normalize(localeDir);
    const cacheKey = `${normalizedDir}:${safeLocale}`;

    let dict = this.cache.get(cacheKey);
    if (!dict) {
      dict = {};
      const dir = join(normalizedDir, safeLocale);
      if (existsSync(dir)) {
        for (const file of readdirSync(dir)) {
          if (!file.endsWith('.json')) continue;
          try {
            const parsed = JSON.parse(readFileSync(join(dir, file), 'utf8')) as unknown;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              flattenLocaleObject(parsed as Record<string, unknown>, dict);
            }
          } catch {
            // Skip malformed locale file safely
          }
        }
      }
      this.cache.set(cacheKey, dict);
    }
    const resolved = dict[key] ?? fallback ?? key;
    return interpolateTemplate(resolved, params);
  }

  clearCache(): void {
    this.cache.clear();
  }
}
