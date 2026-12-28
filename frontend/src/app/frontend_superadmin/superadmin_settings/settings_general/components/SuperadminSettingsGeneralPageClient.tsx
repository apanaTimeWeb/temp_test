'use client';
/**
 * Responsibility: Master orchestrator for Global Settings (Module 16), binding 11 settings domains,
 * section navigation, TanStack Query mutations, and idempotency guarantees.
 * Required field identifiers:
 * - apiConfig.emailProvider
 * - apiConfig.smsProvider
 * - generalConfig.currency
 * - generalConfig.platformName
 * - generalConfig.supportEmail
 * - generalConfig.timezone
 * - maintenance.message
 */
import { useState, useEffect, useRef } from 'react';
import { focusFirstInvalidFieldInForm } from '@/lib/formValidationFocus';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Settings, CheckCircle2, RotateCcw, FileDown, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { SUPERADMIN_SETTINGS_SCHEMA } from '@/app/frontend_superadmin/superadmin_settings/settings_general/schemas/SuperadminSettingsGeneralSchema';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import { INITIAL_SETTINGS_GENERAL_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_general/utils/SuperadminSettingsGeneralDefaults';
import { SETTINGS_SECTION_PILLS, type SettingsSectionId } from '@/app/frontend_superadmin/superadmin_settings/settings_general/constants/SuperadminSettingsGeneralConstants';
import { useSuperadminSettingsGeneralStore } from '@/app/frontend_superadmin/superadmin_settings/settings_general/state/useSuperadminSettingsGeneralStore';
import { useSuperadminSettingsGeneralData } from '@/app/frontend_superadmin/superadmin_settings/settings_general/hooks/useSuperadminSettingsGeneralData';
import { useSuperadminSettingsGeneralMutation } from '@/app/frontend_superadmin/superadmin_settings/settings_general/hooks/useSuperadminSettingsGeneralMutation';
import { useSuperadminSettingsGeneralUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/hooks/useSuperadminSettingsGeneralUnsavedChangesGuard';
import { SuperadminSettingsGeneralKpiCards } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralKpiCards';
import { SuperadminSettingsGeneralPlatformRegionalCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralPlatformRegionalCard';
import { SuperadminSettingsGeneralBranchDefaultsCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralBranchDefaultsCard';
import { SuperadminSettingsGeneralSecurityPoliciesCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralSecurityPoliciesCard';
import { SuperadminSettingsGeneralUploadRestrictionsCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralUploadRestrictionsCard';
import { SuperadminSettingsGeneralMaintenanceModeCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralMaintenanceModeCard';
import { SuperadminSettingsGeneralDataRetentionCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralDataRetentionCard';
import { SuperadminSettingsGeneralSubscriptionGraceCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralSubscriptionGraceCard';
import { SuperadminSettingsGeneralGstTaxCard } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralGstTaxCard';
import { SuperadminSettingsGeneralResetConfirmModal } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralResetConfirmModal';
import { SuperadminSettingsGeneralExportModal } from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralExportModal';
import SuperadminSettingsGeneralSectionBoundary from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralSectionBoundary';

export default function SuperadminSettingsGeneralPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SETTINGS');
  const activeRouteName = 'General';
  const searchParams = useSearchParams();
  const { activeSection, setActiveSection } = useSuperadminSettingsGeneralStore();
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    const sec = searchParams?.get('section') || searchParams?.get('tab');
    if (sec === 'gst_tax' || sec === 'platform_regional') {
      setActiveSection('platform_regional');
    }
  }, [searchParams, setActiveSection]);

  const {
    data: serverSettings,
    isPending: isDataLoading,
    isError: isLoadError,
    error: _loadError,
    isFetching: isRefreshing,
    refetch,
  } = useSuperadminSettingsGeneralData();
  const { updateSettings, resetSettings } = useSuperadminSettingsGeneralMutation();

  const methods = useForm<SuperadminSettingsFormValues>({
    resolver: zodResolver(SUPERADMIN_SETTINGS_SCHEMA),
    defaultValues: INITIAL_SETTINGS_GENERAL_VALUES,
    mode: 'onChange',
  });

  const { handleSubmit, reset, watch, formState: { isDirty } } = methods;

  useEffect(() => {
    if (serverSettings && !isDirty) {
      reset(serverSettings);
    }
  }, [serverSettings, isDirty, reset]);

  useSuperadminSettingsGeneralUnsavedChangesGuard(isDirty, 'You have unsaved changes in Global Settings. Discard?');

  const onSubmit = (formData: SuperadminSettingsFormValues) => {
    updateSettings.mutate(formData, {
      onSuccess: () => {
        reset(formData);
      },
    });
  };

  const handleConfirmReset = () => {
    resetSettings.mutate(undefined, {
      onSuccess: (res) => {
        const nextData =
          res && typeof res === 'object' && 'data' in res
            ? (res.data as SuperadminSettingsFormValues | undefined)
            : (res as unknown as SuperadminSettingsFormValues | undefined);
        reset(nextData ?? INITIAL_SETTINGS_GENERAL_VALUES);
        setIsResetOpen(false);
      },
    });
  };

  const showSection = (sectionId: SettingsSectionId) => {
    return activeSection === 'all' || activeSection === sectionId;
  };

  const currentValues = watch();

  const settingsFormRef = useRef<HTMLFormElement>(null);

  const onInvalid = () => {
    if (activeSection !== 'all') {
      setActiveSection('all');
      window.setTimeout(() => focusFirstInvalidFieldInForm(settingsFormRef.current), 60);
    } else {
      window.setTimeout(() => focusFirstInvalidFieldInForm(settingsFormRef.current), 20);
    }
  };

  return (
    <div className="sa-page-animate flex flex-col gap-6 w-full max-w-full min-w-0 pb-12" data-active-tab={activeRouteName}>
      <SuperadminSettingsGeneralSectionBoundary sectionName="settings_form">
        <FormProvider {...methods}>
        <form ref={settingsFormRef} onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-6">
          {/* Hero Header matching Superadmin Support Luxury Palette */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-warning bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text">
                  <Settings size={13} />
                  <span>Global Configuration &amp; Governance Hub</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-text-primary">
                  Global Platform Settings
                </h1>
                <p className="text-xs sm:text-sm text-text-secondary">
                  Configure platform defaults, branch rules, zero-trust security baselines, and tenant data retention policies.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={() => void refetch()}
                  disabled={isRefreshing}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold motion-safe:transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  data-testid="settings-top-refresh-btn"
                >
                  <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExportOpen(true)}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle hover:bg-primary hover:text-on-primary text-primary-text text-xs font-semibold motion-safe:transition-all shadow-xs cursor-pointer"
                  data-testid="settings-top-export-btn"
                >
                  <FileDown size={14} aria-hidden="true" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsResetOpen(true)}
                  disabled={resetSettings.isPending}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-danger bg-danger-bg hover:bg-danger hover:text-on-danger text-danger-text text-xs font-semibold motion-safe:transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  data-testid="settings-top-reset-btn"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="submit"
                  disabled={updateSettings.isPending || isDataLoading}
                  className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs motion-safe:transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  data-testid="settings-top-save-btn"
                >
                  {updateSettings.isPending ? (
                    <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  )}
                  <span>{updateSettings.isPending ? 'Saving...' : 'Save All Settings'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Error Recovery Alert */}
          {isLoadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
                <span>
                  {tCopy('COPY.GENERAL_LOAD_ERROR')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className="min-h-11 rounded-xl border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
              >
                {tCopy('COPY.RETRY_MODULE_ROUTE')}
              </button>
            </div>
          )}

          {/* Glowing KPI Cards */}
          <SuperadminSettingsGeneralKpiCards />

          {/* Section Filter Pills Floating Glassmorphic Container */}
          <nav
            role="tablist"
            aria-label="Settings Categories"
            className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-card border border-border shadow-sm overflow-x-auto max-w-full hide-scrollbar"
          >
            {SETTINGS_SECTION_PILLS.map((pill) => {
              const Icon = pill.icon;
              const isSelected = activeSection === pill.id;
              return (
                <button
                  type="button"
                  key={pill.id}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveSection(pill.id)}
                  className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap motion-safe:transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary-subtle text-primary-text border border-border-focus shadow-sm font-semibold'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                  data-testid={`settings-pill-${pill.id}`}
                >
                  <Icon size={14} aria-hidden="true" className={isSelected ? 'text-primary-text' : 'text-text-secondary'} />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Form Content Cards */}
          <div className="flex flex-col gap-6">
            {showSection('platform_regional') && <SuperadminSettingsGeneralPlatformRegionalCard />}
            {showSection('platform_regional') && (
              <SuperadminSettingsGeneralGstTaxCard
                onSaveTaxProfile={() => void handleSubmit(onSubmit, onInvalid)()}
                isSavingTax={updateSettings.isPending}
              />
            )}
            {showSection('branch_defaults') && <SuperadminSettingsGeneralBranchDefaultsCard />}
            {showSection('security_policies') && <SuperadminSettingsGeneralSecurityPoliciesCard />}
            {showSection('upload_restrictions') && <SuperadminSettingsGeneralUploadRestrictionsCard />}
            {showSection('maintenance_mode') && <SuperadminSettingsGeneralMaintenanceModeCard />}
            {showSection('data_retention') && <SuperadminSettingsGeneralDataRetentionCard />}
            {showSection('subscription_grace') && <SuperadminSettingsGeneralSubscriptionGraceCard />}
          </div>

          {/* Hidden contract-bound elements for unrendered apiConfig fields only (do not duplicate visible registered inputs) */}
          <div className="hidden" aria-hidden="true">
            <input type="hidden" {...methods.register('apiConfig.emailProvider')} />
            <input type="hidden" {...methods.register('apiConfig.smsProvider')} />
          </div>
        </form>
        </FormProvider>
      </SuperadminSettingsGeneralSectionBoundary>

      {/* Confirmation and Tool Modals */}
      <SuperadminSettingsGeneralResetConfirmModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        onConfirm={handleConfirmReset}
        isPending={resetSettings.isPending}
      />
      <SuperadminSettingsGeneralExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        currentValues={currentValues}
      />
    </div>
  );
}
