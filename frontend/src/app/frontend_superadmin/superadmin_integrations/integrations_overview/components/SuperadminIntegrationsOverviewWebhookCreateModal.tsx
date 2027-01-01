// components/SuperadminIntegrationsOverviewWebhookCreateModal.tsx
// RESPONSIBILITY: Modal form for registering a new webhook endpoint with event triggers.
// DATA FLOW: Form inputs -> SuperadminIntegrationsOverviewWebhookCreateModal -> onCreateWebhook.
'use client';

import { Loader2, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  WEBHOOK_EVENT_CATALOG,
  type WebhookEventName,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/constants/superadmin_integrations_overview.constants';
import type { WebhookCreatePayload } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminIntegrationsOverviewWebhookCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateWebhook: (payload: WebhookCreatePayload) => void;
  isCreating?: boolean;
}

export const SuperadminIntegrationsOverviewWebhookCreateModal: React.FC<
  SuperadminIntegrationsOverviewWebhookCreateModalProps
> = ({ isOpen, onClose, onCreateWebhook, isCreating = false }) => {
  const [newUrl, setNewUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<WebhookEventName[]>([
    'tenant.created',
    'payment.success',
  ]);

  if (!isOpen) return null;

  const validateWebhookUrl = (raw: string): string | null => {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:') return 'Webhook URL must use HTTPS.';
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' || host === '::1' || host.endsWith('.local') ||
        /^127\./.test(host) || /^10\./.test(host) || /^169\.254\./.test(host) ||
        /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return 'Webhook URL must not target private, loopback, or metadata hosts.';
      }
      return null;
    } catch {
      return 'Enter a valid HTTPS webhook URL.';
    }
  };

  const handleToggleEvent = (ev: WebhookEventName) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = newUrl.trim();
    const trimmedDesc = newDesc.trim();
    if (!trimmedUrl || !trimmedDesc || selectedEvents.length === 0) return;
    const validationErr = validateWebhookUrl(trimmedUrl);
    if (validationErr) {
      setUrlError(validationErr);
      return;
    }
    setUrlError(null);
    try {
      await Promise.resolve(onCreateWebhook({
        url: trimmedUrl,
        description: trimmedDesc,
        events: selectedEvents,
        isActive: true,
      }));
      setNewUrl('');
      setNewDesc('');
      onClose();
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to save webhook endpoint.');
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="webhook-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 id="webhook-modal-title" className="text-sm font-bold text-text-primary">
            Register New Webhook Endpoint
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg cursor-pointer motion-safe:transition-colors p-1"
            title="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={(e) => { void handleCreateSubmit(e); }} noValidate className="mt-4 space-y-3.5 text-xs">
          <div>
            <label htmlFor="webhook-target-url" className="block font-medium text-text-primary mb-1">
              Webhook Target URL (HTTPS only)
            </label>
            <input maxLength={255}
              id="webhook-target-url"
              type="url"
              required
              value={newUrl}
              onChange={(e) => { setNewUrl(e.target.value); if (urlError) setUrlError(null); }}
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? 'webhook-target-url-error' : undefined}
              placeholder="https://api.yourdomain.com/webhooks/listen"
              className={`w-full font-mono rounded-xl border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${urlError ? 'border-danger' : 'border-border'}`}
            />
            {urlError ? (
              <p id="webhook-target-url-error" role="alert" className="mt-1 text-xs font-medium text-danger-text">
                {urlError}
              </p>
            ) : null}
          </div>

          <div>
            <label className="block font-medium text-text-primary mb-1">
              Description / Consumer Name
            </label>
            <input id="sa-webhook-description" name="webhookDescription" maxLength={100}
              type="text"
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="e.g. ERP integration or Webhook notification service"
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div>
            <label className="block font-medium text-text-primary mb-1">
              Subscribe to Events
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2.5 rounded-xl border border-border bg-surface">
              {WEBHOOK_EVENT_CATALOG.map((ev) => (
                <label
                  key={ev}
                  className="inline-flex items-center gap-2 cursor-pointer text-xs text-text-primary hover:text-primary-text motion-safe:transition-colors"
                >
                  <input
                    id={`sa-webhook-event-${ev}`}
                    name={`webhookEvent_${ev}`}
                    type="checkbox"
                    checked={selectedEvents.includes(ev)}
                    onChange={() => handleToggleEvent(ev)}
                    className="rounded border-border bg-input text-primary-text focus:ring-focus-ring"
                  />
                  <span className="font-mono truncate">{ev}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-1.5 font-semibold text-on-primary cursor-pointer min-w-32 justify-center shadow-card motion-safe:transition-colors"
            >
              {isCreating ? <Loader2 size={13} className="motion-safe:animate-spin" /> : <Plus size={13} />}
              <span>Save Endpoint</span>
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
};
