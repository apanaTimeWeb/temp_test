// RESPONSIBILITY: Runtime i18n locale message resolver loading en/hi JSON bundles for backend-manager (Rule 107).
// FLOW: Request Accept-Language -> ManagerI18nService -> Localized Message
import { Injectable } from '@nestjs/common';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * [Scope: TENANT_DB] manager-i18n.service implementation.
 */
@Injectable()
export class ManagerI18nService {
  private readonly cache = new Map<string, Record<string, string>>();

  translate(localeDir: string, locale: 'en' | 'hi', key: string, fallback?: string): string {
    const cacheKey = `${localeDir}:${locale}`;
    let dict = this.cache.get(cacheKey);
    if (!dict) {
      dict = {};
      const dir = join(localeDir, locale);
      if (existsSync(dir)) {
        for (const file of readdirSync(dir)) {
          if (!file.endsWith('.json')) continue;
          try {
            const parsed = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Record<string, string>;
            Object.assign(dict, parsed);
          } catch {
            // Skip malformed locale file safely
          }
        }
      }
      this.cache.set(cacheKey, dict);
    }
    return dict[key] ?? fallback ?? key;
  }
}
