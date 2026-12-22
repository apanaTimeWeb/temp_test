'use client';

// RESPONSIBILITY: Route-level loading boundary for billing_transactions using leaf-local matching skeleton.
import { useTranslations } from 'next-intl';
import { SuperadminBillingTransactionsSkeleton } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsSkeleton';

export default function ModuleLoading() {
  const t = useTranslations('SUPERADMIN_BILLING');
  return <SuperadminBillingTransactionsSkeleton label={t('COPY.LOADING_MODULE')} />;
}
