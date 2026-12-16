'use client';
// RESPONSIBILITY: Manage branding form state, TanStack Query v5 server sync, CSS preview variables, and idempotent PUT updates.
// DATA FLOW: SuperadminSettingsBrandingPageClient -> useSuperadminSettingsBranding -> TanStack Query -> API -> backend controller.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchBrandingSettings,
  updateBrandingSettings,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.api';
import { SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.query_keys';
import {
  SuperadminSettingsBrandingSchema,
  type SuperadminSystemBrandingFormValues,
} from '@/app/frontend_superadmin/superadmin_settings/settings_branding/schemas/SuperadminSettingsBrandingSchema';
import { useSuperadminSettingsBrandingUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/hooks/useSuperadminSettingsBrandingUnsavedChangesGuard';
import { SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/constants/SuperadminSettingsBrandingStaticConstants';

const FALLBACK_PRIMARY_HEX = '#4f46e5';
const FALLBACK_ACCENT_HEX = '#0ea5e9';

const readToken = (token: string) =>
  typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token).trim();

export const normalizeHexColor = (value?: string | null): string | null =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : null;

export function useSuperadminSettingsBranding() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const saveKeyRef = useRef<string | null>(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [activePreviewTab, setActivePreviewTab] = useState<'all' | 'sidebar' | 'login' | 'idcard'>('all');

  const formMethods = useForm<SuperadminSystemBrandingFormValues>({
    resolver: zodResolver(SuperadminSettingsBrandingSchema),
    defaultValues: {
      ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
      primaryColor: FALLBACK_PRIMARY_HEX,
      accentColor: FALLBACK_ACCENT_HEX,
      logoUrl: null,
      logoFileName: null,
    },
    mode: 'onBlur',
  });

  const { watch, setValue, reset, handleSubmit, formState } = formMethods;
  useSuperadminSettingsBrandingUnsavedChangesGuard(formState.isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));
  const form = watch();

  const brandingQuery = useQuery({
    queryKey: SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.all,
    queryFn: fetchBrandingSettings,
    staleTime: 60_000,
    gcTime: 300_000,
  });

  useEffect(() => {
    if (brandingQuery.data) {
      reset({
        ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
        ...brandingQuery.data,
        logoUrl: brandingQuery.data.logoUrl ?? null,
        logoFileName: brandingQuery.data.logoFileName ?? null,
      });
    }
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
    const defaultPrimary = normalizeHexColor(readToken('--branding-primary-default')) ?? FALLBACK_PRIMARY_HEX;
    const defaultAccent = normalizeHexColor(readToken('--branding-accent-default')) ?? FALLBACK_ACCENT_HEX;
    reset(
      {
        ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
        primaryColor: defaultPrimary,
        accentColor: defaultAccent,
        logoUrl: null,
        logoFileName: null,
      },
      { keepDefaultValues: true },
    );
    setValidationMessage('Default branding values restored in editor. Click Save Branding to persist.');
  }, [reset]);

  const applyPreset = useCallback(
    (p: string, a: string) => {
      setValue('primaryColor', p, { shouldValidate: true, shouldDirty: true });
      setValue('accentColor', a, { shouldValidate: true, shouldDirty: true });
    },
    [setValue],
  );

  const handleLogoChange = useCallback(
    (logoUrl: string | null, logoFileName: string | null) => {
      setValue('logoUrl', logoUrl, { shouldValidate: true, shouldDirty: true });
      setValue('logoFileName', logoFileName, { shouldValidate: true, shouldDirty: true });
    },
    [setValue],
  );

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemBrandingFormValues) => {
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      return updateBrandingSettings(
        {
          libraryName: data.libraryName,
          tagline: data.tagline,
          primaryColor: data.primaryColor,
          accentColor: data.accentColor,
          logoUrl: data.logoUrl ?? null,
          logoFileName: data.logoFileName ?? null,
        },
        key,
      );
    },
    onSuccess: (saved) => {
      saveKeyRef.current = null;
      reset({
        ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
        ...saved,
        logoUrl: saved.logoUrl ?? null,
        logoFileName: saved.logoFileName ?? null,
      });
      setValidationMessage('Branding settings saved to database.');
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.all });
      toast.success('Branding settings saved.', { id: 'superadmin:settings_branding:save-success' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Operation failed', {
        id: 'superadmin:settings_branding:save-error',
      });
    },
  });

  const handleSave = handleSubmit((data) => {
    saveMutation.mutate(data);
  });

  const errorMessage = brandingQuery.isError
    ? brandingQuery.error instanceof Error
      ? brandingQuery.error.message
      : 'Failed to load branding settings'
    : null;

  return {
    tCopy,
    containerRef,
    loading: brandingQuery.isPending,
    isSaving: saveMutation.isPending,
    errorMessage,
    validationMessage,
    activePreviewTab,
    setActivePreviewTab,
    form,
    register: formMethods.register,
    errors: formState.errors,
    setValue,
    handleReset,
    applyPreset,
    handleLogoChange,
    handleSave,
    refetch: brandingQuery.refetch,
  };
}
