'use client';

// RESPONSIBILITY: Route-level loading boundary for billing_revenue_reports using leaf-local matching skeleton.
import { useTranslations } from 'next-intl';
import { SuperadminBillingRevenueReportsSkeleton } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingRevenueReportsSkeleton';

export default function ModuleLoading() {
  const t = useTranslations('SUPERADMIN_BILLING');
  return <SuperadminBillingRevenueReportsSkeleton label={t('COPY.LOADING_MODULE')} />;
}
