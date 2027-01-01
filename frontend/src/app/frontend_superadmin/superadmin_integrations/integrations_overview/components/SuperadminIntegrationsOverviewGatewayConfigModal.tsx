// components/SuperadminIntegrationsOverviewGatewayConfigModal.tsx
// RESPONSIBILITY: Modal for editing provider credentials, environment, and testing live ping.
// DATA FLOW: Selected gateway -> SuperadminIntegrationsOverviewGatewayConfigModal -> onSave.
'use client';

import { Activity, AlertCircle, Key, Loader2, Save, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type {
  GatewayUpdatePayload,
  IntegrationEnvironment,
  IntegrationGatewayItem,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminIntegrationsOverviewGatewayConfigModalProps {
  gateway: IntegrationGatewayItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: string, payload: GatewayUpdatePayload) => void;
  onTestPing: (id: string) => void;
  isSaving?: boolean;
  isPinging?: boolean;
}

export const SuperadminIntegrationsOverviewGatewayConfigModal: React.FC<
  SuperadminIntegrationsOverviewGatewayConfigModalProps
> = ({ gateway, isOpen, onClose, onSave, onTestPing, isSaving = false, isPinging = false }) => {
  const [environment, setEnvironment] = useState<IntegrationEnvironment>('Production');
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [isEnabled, setIsEnabled] = useState(true);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (gateway) {
      setEnvironment(gateway.environment);
      setCredentials({ ...gateway.credentialsMasked });
      setIsEnabled(gateway.isEnabled);
      setNotes(gateway.notes ?? '');
    }
  }, [gateway]);

  if (!isOpen || !gateway) return null;

  const handleCredentialChange = (key: string, val: string) => {
    setCredentials((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(gateway.id, {
      environment,
      credentials,
      isEnabled,
      notes,
    });
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gateway-config-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-bg text-purple-text border border-border">
              <Key size={18} />
            </div>
            <div>
              <h2 id="gateway-config-modal-title" className="text-base font-bold text-text-primary">
                Configure {gateway.name}
              </h2>
              <p className="text-xs text-text-secondary">Manage API keys, environment, and operational parameters</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            title="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
          {/* Environment and Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-text-primary mb-1">Environment</label>
              <select id="sup-integrations-overview-gateway-config-m-environment" name="sup-integrations-overview-gateway-config-m-environment"
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as IntegrationEnvironment)}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="Production">Production (Live)</option>
                <option value="Sandbox">Sandbox (Test Mode)</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-text-primary mb-1">Integration Status</label>
              <select id="sup-integrations-overview-gateway-config-m-field" name="sup-integrations-overview-gateway-config-m-field"
                value={isEnabled ? 'enabled' : 'disabled'}
                onChange={(e) => setIsEnabled(e.target.value === 'enabled')}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="enabled">Active / Enabled</option>
                <option value="disabled">Inactive / Disabled</option>
              </select>
            </div>
          </div>

          {/* Credentials Key-Values */}
          <div className="space-y-2.5 pt-1">
            <label className="block font-semibold text-text-primary">API Credentials & Secrets</label>
            <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
              {Object.entries(credentials).map(([key, val]) => (
                <div key={key} className="space-y-1">
                  <label htmlFor={`sa-gateway-cred-${key}`} className="text-xs font-medium text-text-secondary uppercase tracking-wider">{key}</label>
                  <input id={`sa-gateway-cred-${key}`} name={`credential_${key}`} maxLength={100}
                    type="text"
                    value={val}
                    onChange={(e) => handleCredentialChange(key, e.target.value)}
                    placeholder={`Enter ${key}...`}
                    className="w-full font-mono rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-purple-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-warning-text flex items-center gap-1.5">
              <AlertCircle size={13} className="text-warning-text shrink-0" />
              Secrets are encrypted with AES-GCM-256 before storage and never returned in plain-text.
            </p>
          </div>

          {/* Operational Notes */}
          <div>
            <label className="block font-medium text-text-primary mb-1">Operational Notes / Webhook URL</label>
            <input id="sup-integrations-overview-gateway-config-m-notes" name="sup-integrations-overview-gateway-config-m-notes" maxLength={250}
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Callback URL, account limits, dedicated cluster details..."
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onTestPing(gateway.id)}
              disabled={isPinging}
              className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 font-medium text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors min-w-28 justify-center shadow-card disabled:opacity-50"
            >
              {isPinging ? <Loader2 size={13} className="motion-safe:animate-spin text-info-text" /> : <Activity size={13} />}
              <span>Test Ping</span>
            </button>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-32 justify-center shadow-card"
              >
                {isSaving ? <Loader2 size={14} className="motion-safe:animate-spin" /> : <Save size={14} />}
                <span>Save Config</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
};
