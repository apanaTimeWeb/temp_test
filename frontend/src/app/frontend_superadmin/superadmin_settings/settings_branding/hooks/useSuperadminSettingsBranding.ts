'use client';
// RESPONSIBILITY: Manage branding form state, TanStack Query v5 server sync, CSS preview vars, and idempotent PUT (<=150 lines).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { fetchBrandingSettings, updateBrandingSettings } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.api';
import { SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.query_keys';
import { SuperadminSettingsBrandingSchema, type SuperadminSystemBrandingFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/schemas/SuperadminSettingsBrandingSchema';
import { useSuperadminSettingsBrandingUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/hooks/useSuperadminSettingsBrandingUnsavedChangesGuard';
import { SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/constants/SuperadminSettingsBrandingStaticConstants';
import {
  BRANDING_FALLBACK_ACCENT_HEX, BRANDING_FALLBACK_PRIMARY_HEX,
  normalizeBrandingHexColor, readBrandingCssToken, readBrandingSessionScope,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingEnvelope';
import { formatSettingsBrandingErrorTag } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/utils/SuperadminSettingsBrandingError';

export const normalizeHexColor = normalizeBrandingHexColor;

export function useSuperadminSettingsBranding() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const scope = useMemo(() => readBrandingSessionScope(), []);
  const scopedKey = useMemo(() => SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.scopedDetail(scope, 'global'), [scope]);
  const containerRef = useRef<HTMLDivElement>(null);
  const saveKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [activePreviewTab, setActivePreviewTab] = useState<'all' | 'sidebar' | 'login' | 'idcard'>('all');

  const formMethods = useForm<SuperadminSystemBrandingFormValues>({
    resolver: zodResolver(SuperadminSettingsBrandingSchema),
    defaultValues: { ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS, primaryColor: BRANDING_FALLBACK_PRIMARY_HEX, accentColor: BRANDING_FALLBACK_ACCENT_HEX, logoUrl: null, logoFileName: null },
    mode: 'onBlur',
  });

  const { watch, setValue, reset, handleSubmit, formState } = formMethods;
  useSuperadminSettingsBrandingUnsavedChangesGuard(formState.isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));
  const form = watch();

  const brandingQuery = useQuery({ queryKey: scopedKey, queryFn: fetchBrandingSettings, staleTime: 60_000, gcTime: 300_000 });

  useEffect(() => {
    if (brandingQuery.data) reset({ ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS, ...brandingQuery.data, logoUrl: brandingQuery.data.logoUrl ?? null, logoFileName: brandingQuery.data.logoFileName ?? null });
  }, [brandingQuery.data, reset]);

  useEffect(() => {
    if (!containerRef.current) return;
    const primaryColor = normalizeHexColor(form.primaryColor);
    const accentColor = normalizeHexColor(form.accentColor);
    if (!primaryColor || !accentColor) return;
    containerRef.current.style.setProperty('--preview-primary', primaryColor);
    containerRef.current.style.setProperty('--preview-accent', accentColor);
  }, [form.primaryColor, form.accentColor]);

  const handleReset = useCallback(() => {
    reset({
      ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
      primaryColor: normalizeHexColor(readBrandingCssToken('--branding-primary-default')) ?? BRANDING_FALLBACK_PRIMARY_HEX,
      accentColor: normalizeHexColor(readBrandingCssToken('--branding-accent-default')) ?? BRANDING_FALLBACK_ACCENT_HEX,
      logoUrl: null, logoFileName: null,
    }, { keepDefaultValues: true });
    setValidationMessage(tCopy('COPY.BRANDING_RESET_NOTICE'));
  }, [reset, tCopy]);

  const applyPreset = useCallback((p: string, a: string) => {
    setValue('primaryColor', p, { shouldValidate: true, shouldDirty: true });
    setValue('accentColor', a, { shouldValidate: true, shouldDirty: true });
  }, [setValue]);

  const handleLogoChange = useCallback((logoUrl: string | null, logoFileName: string | null) => {
    setValue('logoUrl', logoUrl, { shouldValidate: true, shouldDirty: true });
    setValue('logoFileName', logoFileName, { shouldValidate: true, shouldDirty: true });
  }, [setValue]);

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemBrandingFormValues) => {
      const payload = { libraryName: data.libraryName, tagline: data.tagline, primaryColor: data.primaryColor, accentColor: data.accentColor, logoUrl: data.logoUrl ?? null, logoFileName: data.logoFileName ?? null };
      const sig = JSON.stringify(payload);
      if (saveKeyRef.current?.sig !== sig) saveKeyRef.current = { sig, key: createIdempotencyKey() };
      return updateBrandingSettings(payload, saveKeyRef.current.key);
    },
    onSuccess: (saved) => {
      saveKeyRef.current = null;
      queryClient.setQueryData(scopedKey, saved);
      reset({ ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS, ...saved, logoUrl: saved.logoUrl ?? null, logoFileName: saved.logoFileName ?? null });
      setValidationMessage(tCopy('COPY.BRANDING_SAVED_DB'));
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.scopedAll(scope) });
      toast.success(tCopy('COPY.BRANDING_SAVE_SUCCESS'), { id: 'superadmin:settings_branding:save-success' });
    },
    onError: (err) => { toast.error(`${tCopy('COPY.BRANDING_SAVE_ERROR')}${formatSettingsBrandingErrorTag(err)}`, { id: 'superadmin:settings_branding:save-error' }); },
  });

  const handleSave = handleSubmit((data) => { saveMutation.mutate(data); });
  const errorMessage = brandingQuery.isError ? 'BRANDING_LOAD_ERROR' : null;

  return {
    tCopy, containerRef, loading: brandingQuery.isPending, isSaving: saveMutation.isPending,
    errorMessage, validationMessage, activePreviewTab, setActivePreviewTab,
    form, register: formMethods.register, errors: formState.errors, setValue,
    handleReset, applyPreset, handleLogoChange, handleSave, refetch: brandingQuery.refetch,
  };
}
