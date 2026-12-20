// FLOW: Route/resource miss -> superadmin_security/security_password_policy/not-found.tsx -> localized not-found UI.
/** Responsibility: localized not-found boundary for the owning Superadmin leaf. */
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_SECURITY_PASSWORD_POLICY_ROUTES } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/config/superadmin_security_password_policy.url_config';

/**
 * Performs the superadmin module not found operation within security password policy; inputs and outputs follow the declared TypeScript contract.
 */
export default function SuperadminModuleNotFound() {
  const t = useTranslations('SUPERADMIN_SECURITY');
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center p-4">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-xl" role="status">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-input text-text-secondary">
          <FileQuestion size={28} aria-hidden="true" />
        </div>
        <h1 className="text-lg sm:text-xl font-bold text-text-primary">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
        <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
        <div className="mt-6 flex justify-center">
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-6 py-2.5 text-xs sm:text-sm font-semibold text-on-primary shadow-md motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer"
            href={SUPERADMIN_SECURITY_PASSWORD_POLICY_ROUTES.SUPERADMIN_SECURITY_PASSWORD_POLICY_URLS.DASHBOARD_OVERVIEW}
            data-testid="superadmin-security-password-policy-not-found-dashboard-link"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{t('COPY.BACK_TO_DASHBOARD')}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
