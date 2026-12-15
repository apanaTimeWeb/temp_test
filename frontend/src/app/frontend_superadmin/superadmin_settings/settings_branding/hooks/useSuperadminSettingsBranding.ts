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
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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

const readToken = (token: string) =>
  typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token).trim();

export const normalizeHexColor = (value: string): string | null =>
  /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : null;

/**
 * Owns live branding settings loading, RHF + Zod validation, CSS preview variable sync,
 * unsaved-changes guarding, and idempotent PUT updates.
 */
export function useSuperadminSettingsBranding() {
  const tCopy = useTranslations('SUPERADMIN_SYSTEM');
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const saveKeyRef = useRef<string | null>(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [activePreviewTab, setActivePreviewTab] = useState<'all' | 'sidebar' | 'login' | 'idcard'>('all');

  const formMethods = useForm<SuperadminSystemBrandingFormValues>({
    resolver: zodResolver(SuperadminSettingsBrandingSchema),
    defaultValues: { ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS, primaryColor: '', accentColor: '' },
    mode: 'onBlur',
  });

  const { watch, setValue, reset, handleSubmit, formState } = formMethods;
  useSuperadminSettingsBrandingUnsavedChangesGuard(formState.isDirty, tCopy('COPY.UNSAVED_CHANGES_WARNING'));
  const form = watch();

  const brandingQuery = useQuery({
    queryKey: SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS.all,
    queryFn: async () => {
      const res = await fetchBrandingSettings();
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to load branding settings');
      }
      return extractSuperadminObject(res) as Partial<SuperadminSystemBrandingFormValues> | null;
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });

  // Effect contract: initialize CSS theme color defaults on mount.
  useEffect(() => {
    const defaultPrimary = readToken('--branding-primary-default');
    const defaultAccent = readToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultAccent) setValue('accentColor', defaultAccent, { shouldValidate: true });
  }, [setValue]);

  // Effect contract: hydrate RHF state from live TanStack Query payload.
  useEffect(() => {
    if (brandingQuery.data) {
      reset({
        ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
        ...brandingQuery.data,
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
    reset({
      ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
      primaryColor: readToken('--branding-primary-default'),
      accentColor: readToken('--branding-accent-default'),
    });
    setValidationMessage(tCopy('COPY.BRANDING_DEFAULTS_RESTORED_PREVIEW_ONLY'));
  }, [reset, tCopy]);

  const applyPreset = useCallback(
    (p: string, a: string) => {
      setValue('primaryColor', p, { shouldValidate: true, shouldDirty: true });
      setValue('accentColor', a, { shouldValidate: true, shouldDirty: true });
    },
    [setValue],
  );

  const saveMutation = useMutation({
    mutationFn: async (data: SuperadminSystemBrandingFormValues) => {
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      const res = await updateBrandingSettings(
        {
          libraryName: data.libraryName,
          tagline: data.tagline,
          primaryColor: data.primaryColor,
          accentColor: data.accentColor,
        },
        key,
      );
      if (res && typeof res === 'object' && 'success' in res && !res.success) {
        throw new Error(res.message || 'Failed to save branding settings');
      }
      return data;
    },
    onSuccess: (data) => {
      saveKeyRef.current = null;
      reset(data);
      setValidationMessage('Branding settings saved successfully.');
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
    tCopy, containerRef, loading: brandingQuery.isPending, errorMessage, validationMessage,
    activePreviewTab, setActivePreviewTab, form, register: formMethods.register,
    errors: formState.errors, setValue, handleReset, applyPreset, handleSave,
  };
}
