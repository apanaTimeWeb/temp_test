'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);
  const saveKeyRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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

  useEffect(() => {
    const defaultPrimary = readToken('--branding-primary-default');
    const defaultAccent = readToken('--branding-accent-default');
    if (defaultPrimary) setValue('primaryColor', defaultPrimary, { shouldValidate: true });
    if (defaultAccent) setValue('accentColor', defaultAccent, { shouldValidate: true });
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    void fetchBrandingSettings()
      .then((res) => {
        if (res && typeof res === 'object' && 'success' in res && !res.success) {
          throw new Error(res.message || 'Failed to load branding settings');
        }
        const payloadObj = extractSuperadminObject(res);
        if (active && payloadObj) {
          reset({
            ...SUPERADMIN_SYSTEM_BRANDING_PAGE_CLIENT_BRANDING_DEFAULTS,
            ...(payloadObj as Partial<SuperadminSystemBrandingFormValues>),
          });
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to load branding settings';
        if (active) setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:settings_branding:load-error' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [setValue, reset]);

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

  const handleSave = handleSubmit(async (data) => {
    const key = saveKeyRef.current ?? createIdempotencyKey();
    saveKeyRef.current = key;
    try {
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
      saveKeyRef.current = null;
      reset(data);
      setValidationMessage('Branding settings saved successfully.');
      toast.success('Branding settings saved.', { id: 'superadmin:settings_branding:save-success' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Operation failed', {
        id: 'superadmin:settings_branding:save-error',
      });
    }
  });

  return {
    tCopy,
    containerRef,
    loading,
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
    handleSave,
  };
}
