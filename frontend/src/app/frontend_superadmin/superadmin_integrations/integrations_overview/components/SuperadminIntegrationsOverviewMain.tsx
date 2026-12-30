// components/SuperadminIntegrationsOverviewMain.tsx
// RESPONSIBILITY: Primary orchestrator assembling top header, KPIs, secondary tabs, panels, and modals.
// DATA FLOW: Hooks -> SuperadminIntegrationsOverviewMain -> Child panels & modals. No direct fetch calls.
'use client';

import {
  Activity,
  Cable,
  CheckCircle2,
  Key,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Webhook,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { IntegrationTabId } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/constants/superadmin_integrations_overview.constants';
import { useSuperadminIntegrationsOverview } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/hooks/useSuperadminIntegrationsOverview';
import { useSuperadminIntegrationsOverviewConfirm } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/hooks/useSuperadminIntegrationsOverviewConfirm';
import { useSuperadminIntegrationsOverviewMutations } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/hooks/useSuperadminIntegrationsOverviewMutations';
import { useSuperadminIntegrationsOverviewStore } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/state/useSuperadminIntegrationsOverviewStore';
import { SuperadminIntegrationsOverviewApiGuardSimulatorModal } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewApiGuardSimulatorModal';
import { SuperadminIntegrationsOverviewApiKeysPanel } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewApiKeysPanel';
import { SuperadminIntegrationsOverviewEntitlementsPanel } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewEntitlementsPanel';
import { SuperadminIntegrationsOverviewErrorFallback } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewErrorFallback';
import { SuperadminIntegrationsOverviewGatewayConfigModal } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewGatewayConfigModal';
import { SuperadminIntegrationsOverviewGatewayGrid } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewGatewayGrid';
import { SuperadminIntegrationsOverviewListSkeleton } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewListSkeleton';
import { SuperadminIntegrationsOverviewLogsPanel } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewLogsPanel';
import { SuperadminIntegrationsOverviewWebhooksPanel } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewWebhooksPanel';
import { SuperadminIntegrationsOverviewKpis } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewKpis';
import { SuperadminIntegrationsOverviewSectionBoundary } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewSectionBoundary';

export const SuperadminIntegrationsOverviewMain: React.FC = () => {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  const {
    activeTab,
    selectedCategory,
    searchQuery,
    handleTabSelect,
    setSelectedCategory,
    setSearchQuery,
    resetFilters,
    openConfigModal,
    closeConfigModal,
    setNewlyCreatedKeyResult,
    setSelectedLogItem,
    summary,
    gateways,
    webhooks,
    webhookRetries,
    apiKeys,
    rateLimits,
    logs,
    entitlements,
    isPending,
    isError,
    refetchAll,
  } = useSuperadminIntegrationsOverview();

  const {
    selectedGateway,
    isConfigModalOpen,
    newlyCreatedKeyResult,
    selectedLogItem,
  } = useSuperadminIntegrationsOverviewStore();

  const confirmAction = useSuperadminIntegrationsOverviewConfirm();
  const mutations = useSuperadminIntegrationsOverviewMutations();

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [isApiGuardOpen, setIsApiGuardOpen] = useState(false);

  const handleToggleGateway = (id: string, currentEnabled: boolean) => {
    setTogglingId(id);
    mutations.toggleGateway.mutate(
      { id, enabled: !currentEnabled },
      { onSettled: () => setTogglingId(null) }
    );
  };

  const handleTestPingGateway = (id: string) => {
    setPingingId(id);
    mutations.testPing.mutate(id, { onSettled: () => setPingingId(null) });
  };

  if (isPending && !summary) {
    return <SuperadminIntegrationsOverviewListSkeleton />;
  }

  if (isError) {
    return <SuperadminIntegrationsOverviewErrorFallback reset={refetchAll} />;
  }

  return (
    <div className="space-y-6" data-testid="superadmin-integrations-main">
      {/* ── Hero Header: Cyber-Luxury Dark Theme ── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-bg opacity-50 blur-2xl" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-purple-bg text-purple-text border border-border shrink-0">
              <Cable size={26} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2">
                  {t('COPY.HEADER_TITLE')}
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full border border-border bg-purple-bg text-purple-text font-semibold">
                  {t('COPY.HEADER_BADGE')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-secondary mt-1 max-w-2xl leading-relaxed">
                {t('COPY.HEADER_SUBTITLE')}
              </p>
            </div>
          </div>

          {/* Secondary Navigation Top Tab Bar */}
          <div
            className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-surface border border-border shadow-card overflow-x-auto shrink-0"
            role="tablist"
          >
            {[
              { id: 'gateways', label: t('COPY.TAB_PROVIDERS'), icon: Layers },
              { id: 'webhooks', label: t('COPY.TAB_WEBHOOKS'), icon: Webhook, badge: summary?.failedWebhooksCount ? `${summary.failedWebhooksCount}` : undefined },
              { id: 'api-keys', label: t('COPY.TAB_API_KEYS'), icon: Key },
              { id: 'logs', label: t('COPY.TAB_LIVE_LOGS'), icon: Activity },
              { id: 'entitlements', label: t('COPY.TAB_PLAN_ACCESS'), icon: ShieldCheck },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabSelect(tab.id as IntegrationTabId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl motion-safe:transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-primary text-on-primary font-bold shadow-card'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-border text-xs font-bold">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={refetchAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-primary motion-safe:transition-all cursor-pointer whitespace-nowrap"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>{t('COPY.REFRESH')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsApiGuardOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-info-bg hover:opacity-90 border border-border text-info-text motion-safe:transition-all cursor-pointer whitespace-nowrap motion-safe:active:scale-95"
            >
              <Terminal size={14} aria-hidden="true" />
              <span>{t('COPY.API_GUARD_PROBE')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Statistics Cards */}
      <SuperadminIntegrationsOverviewKpis summary={summary} />

      {/* Provider Cost Protection Banner */}
      <div className="flex items-start sm:items-center gap-2 rounded-xl border border-border bg-purple-bg px-3.5 py-2 text-xs font-medium text-purple-text">
        <ShieldCheck className="h-4 w-4 text-purple-text shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <span><strong>{t('COPY.COST_BANNER_TITLE')}</strong> {t('COPY.COST_BANNER_BODY')}</span>
      </div>

      {/* ── Active Tab Panel Views ── */}
      <SuperadminIntegrationsOverviewSectionBoundary sectionName={`Integrations ${activeTab}`}>
      {activeTab === 'gateways' && (
        <SuperadminIntegrationsOverviewGatewayGrid
          gateways={gateways}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          onSelectCategory={setSelectedCategory}
          onSearchChange={setSearchQuery}
          onResetFilters={resetFilters}
          onConfigure={openConfigModal}
          onToggle={handleToggleGateway}
          onTestPing={handleTestPingGateway}
          togglingGatewayId={togglingId}
          pingingGatewayId={pingingId}
        />
      )}

      {activeTab === 'webhooks' && (
        <SuperadminIntegrationsOverviewWebhooksPanel
          webhooks={webhooks}
          retries={webhookRetries}
          onCreateWebhook={(p) => mutations.createWebhook.mutateAsync(p)}
          onDeleteWebhook={(id) => mutations.deleteWebhook.mutate(id)}
          onTestPingWebhook={(id) => mutations.testWebhook.mutate(id)}
          onRetryDelivery={(id) => mutations.retryWebhook.mutate(id)}
          onConfirmDelete={(msg) => confirmAction(msg, { destructive: true, title: t('COPY.CONFIRM_DELETE_WEBHOOK') })}
          isCreating={mutations.createWebhook.isPending}
          isRetryingDeliveryId={mutations.retryWebhook.isPending ? (mutations.retryWebhook.variables ?? null) : null}
        />
      )}

      {activeTab === 'api-keys' && (
        <SuperadminIntegrationsOverviewApiKeysPanel
          apiKeys={apiKeys}
          rateLimits={rateLimits}
          newKeyResult={newlyCreatedKeyResult}
          onClearNewKeyResult={() => setNewlyCreatedKeyResult(null)}
          onCreateKey={(p) => mutations.generateKey.mutate(p, { onSuccess: (res) => setNewlyCreatedKeyResult(res.data) })}
          onRotateKey={(id) => mutations.rotateKey.mutate(id, { onSuccess: (res) => setNewlyCreatedKeyResult(res.data) })}
          onRevokeKey={(id) => mutations.revokeKey.mutate(id)}
          onSaveRateLimits={(p) => mutations.saveRateLimits.mutate(p)}
          onConfirmRevoke={(msg) => confirmAction(msg, { destructive: true, title: t('COPY.CONFIRM_REVOKE_KEY') })}
          isGenerating={mutations.generateKey.isPending}
          isSavingLimits={mutations.saveRateLimits.isPending}
        />
      )}

      {activeTab === 'logs' && (
        <SuperadminIntegrationsOverviewLogsPanel
          logs={logs}
          selectedLog={selectedLogItem}
          onSelectLog={setSelectedLogItem}
        />
      )}

      {activeTab === 'entitlements' && (
        <SuperadminIntegrationsOverviewEntitlementsPanel
          entitlements={entitlements}
          onToggleEntitlement={(planId, providerKey, enabled) =>
            mutations.toggleEntitlement.mutate({ planId, providerKey, enabled })
          }
          isUpdating={mutations.toggleEntitlement.isPending}
        />
      )}
      </SuperadminIntegrationsOverviewSectionBoundary>

      {/* ── Modals ── */}
      <SuperadminIntegrationsOverviewGatewayConfigModal
        gateway={selectedGateway}
        isOpen={isConfigModalOpen}
        onClose={closeConfigModal}
        onSave={(id, payload) => {
          mutations.updateGateway.mutate({ id, payload }, { onSuccess: closeConfigModal });
        }}
        onTestPing={(id) => mutations.testPing.mutate(id)}
        isSaving={mutations.updateGateway.isPending}
        isPinging={mutations.testPing.isPending}
      />

      <SuperadminIntegrationsOverviewApiGuardSimulatorModal
        isOpen={isApiGuardOpen}
        onClose={() => setIsApiGuardOpen(false)}
      />
    </div>
  );
};
