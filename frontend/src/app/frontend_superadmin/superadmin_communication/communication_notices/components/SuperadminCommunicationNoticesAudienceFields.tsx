'use client';
// RESPONSIBILITY: Audience targeting, role selection, and delivery channel selector for Platform Notices.
// FLOW: SuperadminCommunicationNoticesModals -> SuperadminCommunicationNoticesAudienceFields -> RHF form state.

import { useMemo, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { AlertTriangle, Building2, Check, Loader2, Search, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSuperadminCommunicationNoticesValidationMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/hooks/useSuperadminCommunicationNoticesValidationMessage';
import type { SuperadminCommunicationNoticeFormValues } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/schemas/SuperadminCommunicationNoticesNoticeSchema';
import type {
  SuperadminCommunicationNoticeDeliveryChannel,
  SuperadminCommunicationNoticeTargetRole,
  SuperadminCommunicationTargetLibrary,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';

interface SuperadminCommunicationNoticesAudienceFieldsProps {
  form: UseFormReturn<SuperadminCommunicationNoticeFormValues>;
  targetLibraries: SuperadminCommunicationTargetLibrary[];
  librariesLoading: boolean;
  librariesError: boolean;
}

export function SuperadminCommunicationNoticesAudienceFields({
  form,
  targetLibraries,
  librariesLoading,
  librariesError,
}: SuperadminCommunicationNoticesAudienceFieldsProps) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');
  const translateValidationMessage = useSuperadminCommunicationNoticesValidationMessage();
  const [librarySearch, setLibrarySearch] = useState('');

  const {
    watch,
    setValue,
    formState: { errors },
  } = form;

  const audienceScope = watch('audienceScope') ?? 'ALL_LIBRARIES';
  const targetLibraryIds = watch('targetLibraryIds') ?? [];
  const targetRoles = watch('targetRoles') ?? ['ADMIN', 'MANAGER'];
  const deliveryChannels = watch('deliveryChannels') ?? ['IN_APP'];
  const whatsappOnly = deliveryChannels.includes('WHATSAPP') && !deliveryChannels.includes('IN_APP');

  const filteredLibraries = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return targetLibraries;
    return targetLibraries.filter(
      (lib) =>
        lib.name.toLowerCase().includes(q) ||
        lib.code.toLowerCase().includes(q) ||
        lib.city.toLowerCase().includes(q),
    );
  }, [targetLibraries, librarySearch]);

  const toggleLibrary = (id: string) => {
    const next = targetLibraryIds.includes(id)
      ? targetLibraryIds.filter((item) => item !== id)
      : [...targetLibraryIds, id];
    setValue('targetLibraryIds', next, { shouldDirty: true, shouldValidate: true });
  };

  const toggleRole = (role: SuperadminCommunicationNoticeTargetRole) => {
    const exists = targetRoles.includes(role);
    if (exists && targetRoles.length <= 1) return;
    const next = exists ? targetRoles.filter((r) => r !== role) : [...targetRoles, role];
    setValue('targetRoles', next, { shouldDirty: true, shouldValidate: true });
  };

  const toggleChannel = (channel: SuperadminCommunicationNoticeDeliveryChannel) => {
    const exists = deliveryChannels.includes(channel);
    if (exists && deliveryChannels.length <= 1) return;
    const next = exists ? deliveryChannels.filter((c) => c !== channel) : [...deliveryChannels, channel];
    setValue('deliveryChannels', next, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-3.5 sm:p-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-primary">
        <Users size={15} className="text-primary-text shrink-0" aria-hidden="true" />
        <span>{tCopy('COPY.NOTICES_AUDIENCE_SECTION_TITLE')}</span>
      </div>

      {/* Scope: All Libraries vs Specific Libraries */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label={tCopy('COPY.NOTICES_AUDIENCE_SCOPE_LABEL')}>
        <button
          type="button"
          role="radio"
          aria-checked={audienceScope === 'ALL_LIBRARIES'}
          onClick={() => {
            setValue('audienceScope', 'ALL_LIBRARIES', { shouldDirty: true, shouldValidate: true });
            setValue('targetLibraryIds', [], { shouldDirty: true, shouldValidate: true });
          }}
          data-testid="superadmin_communication_notices-audience-all"
          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            audienceScope === 'ALL_LIBRARIES'
              ? 'border-primary bg-primary-subtle text-primary-text'
              : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
          }`}
        >
          <span>{tCopy('COPY.NOTICES_AUDIENCE_ALL_LIBRARIES')}</span>
          {audienceScope === 'ALL_LIBRARIES' && <Check size={14} aria-hidden="true" />}
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={audienceScope === 'SPECIFIC_LIBRARIES'}
          onClick={() => setValue('audienceScope', 'SPECIFIC_LIBRARIES', { shouldDirty: true, shouldValidate: true })}
          data-testid="superadmin_communication_notices-audience-specific"
          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
            audienceScope === 'SPECIFIC_LIBRARIES'
              ? 'border-primary bg-primary-subtle text-primary-text'
              : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
          }`}
        >
          <span>{tCopy('COPY.NOTICES_AUDIENCE_SPECIFIC_LIBRARIES')}</span>
          {audienceScope === 'SPECIFIC_LIBRARIES' && <Check size={14} aria-hidden="true" />}
        </button>
      </div>

      {/* Specific Library Multi-Select */}
      {audienceScope === 'SPECIFIC_LIBRARIES' && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <Building2 size={13} aria-hidden="true" />
              {tCopy('COPY.NOTICES_SELECT_LIBRARIES_LABEL')}
            </span>
            <span className="text-[11px] font-semibold text-primary-text">
              {tCopy('COPY.NOTICES_SELECTED_COUNT', { count: targetLibraryIds.length })}
            </span>
          </div>

          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              id="sa-notice-library-search"
              name="librarySearch"
              type="text"
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
              placeholder={tCopy('COPY.NOTICES_SEARCH_LIBRARIES_PLACEHOLDER')}
              aria-label={tCopy('COPY.NOTICES_SEARCH_LIBRARIES_PLACEHOLDER')}
              className="w-full min-h-10 rounded-lg border border-border bg-input pl-9 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {librariesLoading ? (
            <div className="flex items-center gap-2 py-3 text-xs text-text-secondary">
              <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
              <span>{tCopy('COPY.NOTICES_LIBRARIES_LOADING')}</span>
            </div>
          ) : librariesError ? (
            <p className="py-2 text-xs text-danger-text" role="alert">
              {tCopy('COPY.NOTICES_LIBRARIES_ERROR')}
            </p>
          ) : filteredLibraries.length === 0 ? (
            <p className="py-2 text-xs text-text-secondary">{tCopy('COPY.NOTICES_LIBRARIES_EMPTY')}</p>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
              {filteredLibraries.map((lib) => {
                const checked = targetLibraryIds.includes(lib.id);
                return (
                  <label
                    key={lib.id}
                    className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-xs cursor-pointer motion-safe:transition-colors ${
                      checked
                        ? 'border-primary bg-primary-subtle text-text-primary'
                        : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
                    }`}
                  >
                    <input
                      id={`sa-notice-audience-lib-${lib.id}`}
                      name={`noticeAudienceLib_${lib.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLibrary(lib.id)}
                      className="h-4 w-4 accent-primary shrink-0 cursor-pointer"
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold text-text-primary">{lib.name}</span>
                    <span className="shrink-0 text-[11px] font-mono text-text-secondary">
                      {[lib.code, lib.city].filter(Boolean).join(' · ')}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {errors.targetLibraryIds && (
            <p className="text-xs text-danger-text" role="alert">
              {translateValidationMessage(errors.targetLibraryIds.message)}
            </p>
          )}
        </div>
      )}

      {/* Target Roles & Delivery Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            {tCopy('COPY.NOTICES_TARGET_ROLES_LABEL')}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['ADMIN', 'MANAGER'] as const).map((role) => {
              const active = targetRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleRole(role)}
                  data-testid={`superadmin_communication_notices-role-${role.toLowerCase()}`}
                  className={`min-h-11 rounded-lg border px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    active
                      ? 'border-primary bg-primary-subtle text-primary-text'
                      : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
                  }`}
                >
                  {role === 'ADMIN' ? tCopy('COPY.NOTICES_ROLE_ADMIN') : tCopy('COPY.NOTICES_ROLE_MANAGER')}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            {tCopy('COPY.NOTICES_DELIVERY_CHANNELS_LABEL')}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['IN_APP', 'WHATSAPP'] as const).map((channel) => {
              const active = deliveryChannels.includes(channel);
              return (
                <button
                  key={channel}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleChannel(channel)}
                  data-testid={`superadmin_communication_notices-channel-${channel.toLowerCase()}`}
                  className={`min-h-11 rounded-lg border px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    active
                      ? 'border-success bg-success-bg text-success-text'
                      : 'border-border bg-card text-text-secondary hover:bg-surface-hover'
                  }`}
                >
                  {channel === 'IN_APP' ? tCopy('COPY.NOTICES_CHANNEL_IN_APP') : tCopy('COPY.NOTICES_CHANNEL_WHATSAPP')}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {whatsappOnly && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-border bg-warning-bg px-3 py-2.5 text-xs text-warning-text"
        >
          <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{tCopy('COPY.NOTICES_WHATSAPP_ONLY_WARNING')}</span>
        </div>
      )}
    </div>
  );
}
