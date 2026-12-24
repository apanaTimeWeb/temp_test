'use client';

import React, { useMemo } from 'react';
import { Building2, Mail, Phone, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useSuperadminSupportTicketLibraries } from '@/app/frontend_superadmin/superadmin_support/support_tickets/hooks/useSuperadminSupportTicketLookups';
import type { SupportTicketLibraryOptionContract } from '@/app/frontend_superadmin/superadmin_support/support_tickets/schemas/SuperadminSupportTicketsSchema';

interface SuperadminSupportTicketsCreateContactFieldsProps {
  libraryId: string;
  onSelectLibrary: (lib: SupportTicketLibraryOptionContract | null) => void;
  contact: string;
  setContact: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  tenantError?: string;
}

export default function SuperadminSupportTicketsCreateContactFields({
  libraryId,
  onSelectLibrary,
  contact,
  setContact,
  phone,
  setPhone,
  email,
  setEmail,
  tenantError,
}: SuperadminSupportTicketsCreateContactFieldsProps) {
  const t = useTranslations('SUPERADMIN_SUPPORT_TICKETS');
  const librariesQuery = useSuperadminSupportTicketLibraries();
  const libraries = useMemo(() => librariesQuery.data ?? [], [librariesQuery.data]);
  const options = useMemo<ComboboxOption[]>(
    () =>
      libraries.map((lib) => ({
        value: lib.id,
        label: lib.name,
        subLabel: lib.city ? `${lib.code} · ${lib.city}` : lib.code,
        badge: lib.status,
      })),
    [libraries],
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="support-ticket-tenant" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Building2 size={13} className="text-primary-text" />
          <span>{t('COPY.CREATE_LIBRARY_LABEL')}</span>
          <span className="text-danger-text">*</span>
        </label>
        <SearchableCombobox
          id="support-ticket-tenant"
          options={options}
          value={libraryId}
          onChange={(selectedId) => onSelectLibrary(libraries.find((item) => item.id === selectedId) ?? null)}
          placeholder={librariesQuery.isLoading ? t('COPY.LOADING_LIBRARIES') : t('COPY.SELECT_LIBRARY_PLACEHOLDER')}
          searchPlaceholder={t('COPY.SEARCH_LIBRARY_PLACEHOLDER')}
          disabled={librariesQuery.isLoading}
          countLabel="libraries"
          aria-invalid={Boolean(tenantError)}
          aria-describedby={tenantError ? 'support-ticket-tenant-error' : undefined}
          data-testid="superadmin-support-tickets-create-library-combobox"
        />
        {librariesQuery.isError && <p role="alert" className="text-xs text-danger-text mt-1">{t('COPY.LIBRARIES_LOAD_ERROR')}</p>}
        {tenantError && <p id="support-ticket-tenant-error" role="alert" className="text-xs text-danger-text mt-1">{tenantError}</p>}
      </div>

      <div>
        <label htmlFor="support-ticket-contact" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <User size={13} className="text-primary-text" />
          <span>{t('COPY.CREATE_CONTACT_LABEL')}</span>
        </label>
        <input
          id="support-ticket-contact"
          maxLength={120}
          type="text"
          placeholder={t('COPY.CREATE_CONTACT_PLACEHOLDER')}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>

      <div>
        <label htmlFor="support-ticket-phone" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Phone size={13} className="text-primary-text" />
          <span>{t('COPY.CREATE_PHONE_LABEL')}</span>
        </label>
        <input
          id="support-ticket-phone"
          maxLength={24}
          type="tel"
          inputMode="tel"
          pattern="^[0-9+\-\s()]{7,24}$"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
          className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>

      <div>
        <label htmlFor="support-ticket-email" className="block text-xs font-semibold text-text-secondary mb-1.5 flex items-center gap-1.5">
          <Mail size={13} className="text-primary-text" />
          <span>{t('COPY.CREATE_EMAIL_LABEL')}</span>
        </label>
        <input
          id="support-ticket-email"
          maxLength={254}
          type="email"
          placeholder="owner@library.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-11 rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none motion-safe:transition-all"
        />
      </div>
    </div>
  );
}
