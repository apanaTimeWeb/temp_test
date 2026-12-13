'use client';

import { BookOpen, CheckCircle2 } from 'lucide-react';

interface PublicAuthRegistrationBrandHeaderProps {
  title: string;
  description: string;
  demoFillLabel: string;
  demoFillEnabled: boolean;
  isBusy: boolean;
  onDemoFill: () => void;
}

/** Top brand identity badge + card title bar for account registration. */
export function PublicAuthRegistrationBrandBanner() {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="flex items-center gap-3">
        <div className="relative w-11 h-11">
          <div className="absolute inset-0 bg-primary rounded-xl blur-md opacity-40" />
          <div className="relative w-11 h-11 bg-primary rounded-xl flex items-center justify-center shadow-lg border border-border">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
        </div>
        <span className="text-2xl font-black tracking-tight text-primary">
          Library<span className="reg-gradient-text">OS</span>
        </span>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary">
        <CheckCircle2 size={12} className="text-info" />
        Empowering Modern Indian Study Libraries
      </span>
    </div>
  );
}

/** Card header with localized title, subtitle, and opt-in non-production demo fill trigger. */
export default function PublicAuthRegistrationHeader({
  title,
  description,
  demoFillLabel,
  demoFillEnabled,
  isBusy,
  onDemoFill,
}: PublicAuthRegistrationBrandHeaderProps) {
  return (
    <header className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-5">
      <div>
        <h1 id="auth-signup-title" className="text-2xl sm:text-3xl font-black tracking-tight text-primary">
          {title}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-secondary">{description}</p>
      </div>
      {demoFillEnabled && (
        <button
          data-testid="auth-signup-demo-fill"
          type="button"
          disabled={isBusy}
          onClick={onDemoFill}
          className="self-start rounded-lg border border-primary/30 bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary hover:opacity-90 motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {demoFillLabel}
        </button>
      )}
    </header>
  );
}
