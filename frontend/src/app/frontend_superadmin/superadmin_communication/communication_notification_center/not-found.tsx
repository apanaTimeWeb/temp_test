// FLOW: Route/resource miss -> superadmin_communication/communication_notification_center/not-found.tsx -> localized not-found UI.
/** Responsibility: localized not-found boundary for the owning Superadmin leaf. */
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';

/**
 * Performs the superadmin module not found operation within communication notification center; inputs and outputs follow the declared TypeScript contract.
 */
export default async function SuperadminModuleNotFound() {
  const t = await getTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-6 text-text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-text-secondary">{t('NOT_FOUND_MESSAGE')}</p>
      <Link className="sa-btn-primary mt-4 inline-flex min-h-11 items-center" href={SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES.root} data-testid="superadmin-communication-notification-center-not-found-dashboard-link">{t('BACK_TO_CENTER')}</Link>
    </section>
  );
}
