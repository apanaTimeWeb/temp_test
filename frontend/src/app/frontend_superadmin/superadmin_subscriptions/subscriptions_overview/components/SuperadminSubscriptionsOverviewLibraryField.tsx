// RESPONSIBILITY: Render searchable registered-library picker with auto-fill billing email in New Subscription modal.
'use client';

import { useMemo } from 'react';
import { Controller, type Control, type FieldErrors, type UseFormGetValues, type UseFormSetValue } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import type { SubscriptionLibraryCatalogItem } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewQueries';
import type { SuperadminNewSubscriptionValues } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';

interface SuperadminSubscriptionsOverviewLibraryFieldProps {
  control: Control<SuperadminNewSubscriptionValues>;
  errors: FieldErrors<SuperadminNewSubscriptionValues>;
  getValues: UseFormGetValues<SuperadminNewSubscriptionValues>;
  setValue: UseFormSetValue<SuperadminNewSubscriptionValues>;
  libraryCatalog: SubscriptionLibraryCatalogItem[];
  librariesLoading: boolean;
  librariesError: boolean;
}

export default function SuperadminSubscriptionsOverviewLibraryField({
  control,
  errors,
  getValues,
  setValue,
  libraryCatalog,
  librariesLoading,
  librariesError,
}: SuperadminSubscriptionsOverviewLibraryFieldProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const options = useMemo<ComboboxOption[]>(
    () =>
      libraryCatalog.map((lib) => ({
        value: lib.id,
        label: lib.name,
        subLabel: [lib.code, lib.city, lib.status].filter(Boolean).join(' · '),
      })),
    [libraryCatalog],
  );

  const placeholder = librariesLoading
    ? t('COPY.NEW_MODAL_LIBRARIES_LOADING')
    : librariesError
      ? t('COPY.NEW_MODAL_LIBRARIES_ERROR')
      : libraryCatalog.length === 0
        ? t('COPY.NEW_MODAL_LIBRARIES_EMPTY')
        : t('COPY.NEW_MODAL_TENANT_PLACEHOLDER');

  return (
    <div>
      <label htmlFor="new-sub-tenant-name" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
        {t('COPY.NEW_MODAL_TENANT_LABEL')} *
      </label>
      <Controller
        control={control}
        name="libraryId"
        render={({ field }) => (
          <SearchableCombobox
            id="new-sub-tenant-name"
            aria-label={t('COPY.NEW_MODAL_TENANT_LABEL')}
            aria-invalid={Boolean(errors.tenant || errors.libraryId)}
            aria-describedby={errors.tenant || errors.libraryId ? 'new-sub-tenant-name-error' : undefined}
            options={options}
            value={field.value ?? ''}
            onChange={(selectedId) => {
              field.onChange(selectedId || undefined);
              const found = libraryCatalog.find((l) => l.id === selectedId);
              if (!found) {
                setValue('tenant', '', { shouldDirty: true, shouldValidate: true });
                return;
              }
              setValue('tenant', found.name, { shouldDirty: true, shouldValidate: true });
              const currentEmail = getValues('email')?.trim() ?? '';
              if (found.contactEmail && (!currentEmail || libraryCatalog.some((l) => l.contactEmail === currentEmail))) {
                setValue('email', found.contactEmail, { shouldDirty: true, shouldValidate: true });
              }
            }}
            placeholder={placeholder}
            searchPlaceholder={t('COPY.NEW_MODAL_LIBRARY_SEARCH')}
            disabled={librariesLoading}
            clearable={true}
            countLabel={t('COPY.NEW_MODAL_LIBRARIES_COUNT_LABEL')}
          />
        )}
      />
      {(errors.tenant || errors.libraryId) && (
        <p id="new-sub-tenant-name-error" role="alert" className="text-danger-text text-xs mt-1">
          {errors.libraryId?.message ?? errors.tenant?.message}
        </p>
      )}
    </div>
  );
}
