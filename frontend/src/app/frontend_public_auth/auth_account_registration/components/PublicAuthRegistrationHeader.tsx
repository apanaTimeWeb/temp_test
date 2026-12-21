// RESPONSIBILITY: Renders the account registration card title and description header.
'use client';

import type { PublicAuthRegistrationHeaderProps } from '@/app/frontend_public_auth/auth_account_registration/types/public_auth_registration.types';

/** Card header with localized title and subtitle. */
export default function PublicAuthRegistrationHeader({
  title,
  description,
}: PublicAuthRegistrationHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 id="auth-signup-title" className="text-2xl font-black tracking-tight text-text-primary sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-xs text-text-secondary sm:text-sm">{description}</p>
      </div>
    </header>
  );
}
