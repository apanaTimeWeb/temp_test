// RESPONSIBILITY: Renders the confirmation panel displayed after a successful password reset.
'use client';

import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import type { PublicAuthPasswordResetSuccessViewProps } from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

/** Confirmation panel displayed after a successful password reset. */
export default function PublicAuthPasswordResetSuccessView({
  title,
  description,
  backToLoginLabel,
  loginHref,
}: PublicAuthPasswordResetSuccessViewProps) {
  return (
    <div data-testid="auth-reset-completed-state" className="space-y-4 py-2 text-center" role="status" aria-live="polite">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-success bg-success-bg text-success-text">
        <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <h1 id="auth-reset-title" className="text-2xl font-black tracking-tight text-text-primary">
        {title}
      </h1>
      <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">{description}</p>
      <div className="pt-2">
        <Link
          data-testid="auth-reset-back-to-login-link"
          href={loginHref}
          className="flex min-h-11 w-full min-w-44 items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base"
        >
          {backToLoginLabel}
        </Link>
      </div>
    </div>
  );
}
