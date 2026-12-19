'use client';
import { Moon,Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useEffect,useState } from 'react';

/** Toggles the canonical `.dark` class through the application's approved theme provider without SSR hydration mismatch. */
export function AdminShellThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations('ADMIN_SHELL');

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border border-border bg-input text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors motion-safe:duration-base"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? t('SWITCH_TO_LIGHT') : t('SWITCH_TO_DARK')}
      title={isDark ? t('SWITCH_TO_LIGHT') : t('SWITCH_TO_DARK')}
    >
      {isDark ? <Sun size={18} strokeWidth={2} aria-hidden="true" /> : <Moon size={18} strokeWidth={2} aria-hidden="true" />}
    </button>
  );
}
