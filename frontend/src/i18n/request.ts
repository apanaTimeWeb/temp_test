import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { getMergedMessages } from '@/lib/i18n';

const SUPPORTED_LOCALES = ['en', 'hi'] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

function isSupportedLocale(value: string | undefined): value is SupportedLocale {
  return value === 'en' || value === 'hi';
}

function resolveLocaleFromAcceptLanguage(headerValue: string | null): SupportedLocale | null {
  if (!headerValue) return null;
  for (const part of headerValue.split(',')) {
    const tag = part.split(';')[0]?.trim().toLowerCase();
    const base = tag?.split('-')[0];
    if (isSupportedLocale(base)) return base;
  }
  return null;
}

function resolveRequestLocale(): SupportedLocale {
  try {
    const cookieLocale = cookies().get('NEXT_LOCALE')?.value?.trim().toLowerCase();
    if (isSupportedLocale(cookieLocale)) return cookieLocale;
  } catch {
    // Static generation or non-request context falls back safely.
  }

  try {
    const headerLocale = resolveLocaleFromAcceptLanguage(headers().get('accept-language'));
    if (headerLocale) return headerLocale;
  } catch {
    // Static generation or non-request context falls back safely.
  }

  return 'en';
}

export default getRequestConfig(async () => {
  const locale = resolveRequestLocale();
  return {
    locale,
    messages: getMergedMessages(locale),
  };
});
