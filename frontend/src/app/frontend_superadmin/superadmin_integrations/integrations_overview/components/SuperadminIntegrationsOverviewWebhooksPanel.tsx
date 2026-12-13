// components/SuperadminIntegrationsOverviewWebhooksPanel.tsx
// RESPONSIBILITY: Manage webhook endpoints, subscribed event triggers, and failed delivery retries.
// DATA FLOW: Webhooks & Retries arrays -> SuperadminIntegrationsOverviewWebhooksPanel -> retry triggers.
'use client';

import {
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Webhook,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type {
  WebhookCreatePayload,
  WebhookEndpointItem,
  WebhookRetryItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { SuperadminIntegrationsOverviewWebhookCreateModal } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/components/SuperadminIntegrationsOverviewWebhookCreateModal';

interface SuperadminIntegrationsOverviewWebhooksPanelProps {
  webhooks: WebhookEndpointItem[];
  retries: WebhookRetryItem[];
  onCreateWebhook: (payload: WebhookCreatePayload) => void;
  onDeleteWebhook: (id: string) => void;
  onTestPingWebhook: (id: string) => void;
  onRetryDelivery: (deliveryId: string) => void;
  onConfirmDelete: (message: string) => Promise<boolean>;
  isCreating?: boolean;
  isRetryingDeliveryId?: string | null;
}

export const SuperadminIntegrationsOverviewWebhooksPanel: React.FC<
  SuperadminIntegrationsOverviewWebhooksPanelProps
> = ({
  webhooks,
  retries,
  onCreateWebhook,
  onDeleteWebhook,
  onTestPingWebhook,
  onRetryDelivery,
  onConfirmDelete,
  isCreating = false,
  isRetryingDeliveryId,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [copiedSecretId, setCopiedSecretId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopySecret = (secret: string, id: string) => {
    navigator.clipboard.writeText(secret);
    setCopiedSecretId(id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedSecretId(null);
    }, 2000);
  };

  const handleDeleteClick = async (wh: WebhookEndpointItem) => {
    const ok = await onConfirmDelete(
      `Are you sure you want to permanently delete webhook endpoint "${wh.url}"? This action cannot be undone.`
    );
    if (ok) {
      onDeleteWebhook(wh.id);
    }
  };

  return (
    <div className="space-y-6" data-testid="superadmin-webhooks-panel">
      {/* Section 1: Active Webhook Endpoints */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Webhook size={16} className="text-purple-text" />
              Registered Webhook Endpoints
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Dispatches signed HMAC-SHA256 HTTP POST callbacks on platform lifecycle events
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-3.5 py-1.5 text-xs font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-36 justify-center shadow-card"
          >
            <Plus size={14} /> Add Webhook Endpoint
          </button>
        </div>

        <div className="space-y-3">
          {webhooks.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No webhook endpoints registered yet.
            </p>
          ) : (
            webhooks.map((wh) => (
              <div
                key={wh.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-purple-text font-semibold text-xs tracking-tight break-all">
                      {wh.url}
                    </span>
                    <span className="rounded-full bg-success-bg border border-border px-2 py-0.5 text-xs font-semibold text-success-text flex items-center gap-1">
                      <CheckCircle2 size={10} /> Active
                    </span>
                    <span className="text-xs text-text-secondary font-mono">Rate: {wh.successRate}</span>
                  </div>
                  <p className="text-xs text-text-secondary">{wh.description}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {wh.events.map((ev) => (
                      <span
                        key={ev}
                        className="rounded-md bg-card border border-border px-2 py-0.5 text-xs text-text-primary font-mono"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-secondary font-mono pt-1">
                    <span>Signing Secret: {wh.secretMasked}</span>
                    <button
                      type="button"
                      onClick={() => handleCopySecret(wh.secretMasked, wh.id)}
                      aria-label="Copy webhook signing secret"
                      className="text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors p-0.5"
                      title="Copy Secret"
                    >
                      <Copy size={11} />
                    </button>
                    {copiedSecretId === wh.id && (
                      <span className="text-success-text font-sans font-semibold">Copied!</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => onTestPingWebhook(wh.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors shadow-card"
                  >
                    <Send size={11} /> Test Ping
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(wh)}
                    className="inline-flex items-center gap-1 rounded-xl border border-border bg-danger-bg text-danger-text px-2.5 py-1 text-xs font-medium hover:opacity-90 cursor-pointer motion-safe:transition-opacity shadow-card"
                  >
                    <Trash2 size={11} /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section 2: Failed Webhook Retries Queue */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
          <div>
            <h2 className="text-sm font-bold text-warning-text flex items-center gap-2">
              <RefreshCw size={16} className="text-warning-text" />
              Failed Webhook Retries & Dead-Letter Queue
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Automatic exponential backoff with manual replay controls for failed dispatch events
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full border border-border bg-warning-bg text-warning-text font-semibold shrink-0 self-start sm:self-auto">
            {retries.length} Pending In Queue
          </span>
        </div>

        <div className="space-y-3">
          {retries.length === 0 ? (
            <div className="py-6 text-center text-xs text-text-secondary space-y-1">
              <CheckCircle2 size={24} className="mx-auto text-success-text" />
              <p>All webhook events delivered successfully. No failed retries in queue.</p>
            </div>
          ) : (
            retries.map((r) => {
              const isRetrying = isRetryingDeliveryId === r.id;
              return (
                <div
                  key={r.id}
                  className="rounded-xl border border-border bg-warning-bg p-4 space-y-2 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-md border border-border bg-card px-2 py-0.5 text-xs font-bold text-warning-text">
                        HTTP {r.statusCode}
                      </span>
                      <span className="font-mono font-semibold text-text-primary text-xs">
                        {r.eventName}
                      </span>
                      <span className="text-xs text-text-secondary">
                        Attempts: {r.attemptsCount}/{r.maxAttempts}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRetryDelivery(r.id)}
                      disabled={isRetrying}
                      className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl border border-border bg-card text-warning-text px-3 py-1 font-semibold text-xs hover:bg-surface-hover cursor-pointer min-w-32 justify-center shadow-card motion-safe:transition-opacity disabled:opacity-50"
                    >
                      {isRetrying ? (
                        <Loader2 size={12} className="motion-safe:animate-spin text-warning-text" />
                      ) : (
                        <RefreshCw size={12} />
                      )}
                      <span>Retry Delivery Now</span>
                    </button>
                  </div>

                  <p className="text-text-secondary font-mono text-xs truncate">
                    Target: {r.targetUrl}
                  </p>
                  <p className="text-xs text-danger-text">{r.errorMessage}</p>
                  <div className="rounded-lg border border-border bg-card p-2.5 font-mono text-xs text-text-secondary truncate">
                    Payload: {r.payloadSnippet}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* â”€â”€ Add Webhook Modal â”€â”€ */}
      <SuperadminIntegrationsOverviewWebhookCreateModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCreateWebhook={onCreateWebhook}
        isCreating={isCreating}
      />
    </div>
  );
};
