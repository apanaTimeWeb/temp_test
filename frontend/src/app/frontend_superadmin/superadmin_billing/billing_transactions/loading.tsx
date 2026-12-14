'use client';

import { SuperadminPageLoader } from '@/app/frontend_superadmin/components/SuperadminLoader';
import { useTranslations } from 'next-intl';

export default function ModuleLoading() {
  const t = useTranslations('SUPERADMIN_BILLING');
  return <SuperadminPageLoader size="md" icon="credit-card" variant="contra" label={t('COPY.LOADING_MODULE')} />;
}
