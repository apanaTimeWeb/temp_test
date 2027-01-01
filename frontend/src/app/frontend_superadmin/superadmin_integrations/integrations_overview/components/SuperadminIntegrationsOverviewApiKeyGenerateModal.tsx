// components/SuperadminIntegrationsOverviewApiKeyGenerateModal.tsx
// RESPONSIBILITY: Modal for generating a new machine-to-machine API key with permissions and rate limits.
// DATA FLOW: Form inputs -> SuperadminIntegrationsOverviewApiKeyGenerateModal -> onCreateKey.
'use client';

import { Loader2, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import type { ApiKeyCreatePayload } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminIntegrationsOverviewApiKeyGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateKey: (payload: ApiKeyCreatePayload) => void;
  isGenerating?: boolean;
}

export const SuperadminIntegrationsOverviewApiKeyGenerateModal: React.FC<
  SuperadminIntegrationsOverviewApiKeyGenerateModalProps
> = ({ isOpen, onClose, onCreateKey, isGenerating = false }) => {
  const [keyName, setKeyName] = useState('');
  const [roleScope, setRoleScope] = useState('Platform Developer');
  const [rateLimitRpm, setRateLimitRpm] = useState('300');
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [newIpInput, setNewIpInput] = useState('');
  const [ipList, setIpList] = useState<string[]>([]);

  if (!isOpen) return null;

  const handleAddIp = () => {
    if (newIpInput.trim() && !ipList.includes(newIpInput.trim())) {
      setIpList([...ipList, newIpInput.trim()]);
      setNewIpInput('');
    }
  };

  const handleRemoveIp = (ip: string) => {
    setIpList(ipList.filter((item) => item !== ip));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;
    const parsedRpm = rateLimitRpm === '' ? NaN : Number(rateLimitRpm);
    if (!Number.isInteger(parsedRpm) || parsedRpm < 10 || parsedRpm > 5000) {
      setRateLimitError('Rate limit must be between 10 and 5000 requests/min.');
      return;
    }
    setRateLimitError(null);
    onCreateKey({
      name: keyName.trim(),
      roleScope,
      ipAllowlist: ipList,
      rateLimitRpm: parsedRpm,
    });
    setKeyName('');
    onClose();
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 id="api-key-modal-title" className="text-sm font-bold text-text-primary">
            Generate New Platform API Key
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

        <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-text-primary mb-1">
              Key Name / Client Identifier
            </label>
            <input id="sup-integrations-overview-api-key-generate-key-name" name="sup-integrations-overview-api-key-generate-key-name" maxLength={100}
              type="text"
              required
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="e.g. Accounting Daemon, Mobile Sync Service"
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-text-primary mb-1">Role & Permission Scope</label>
              <select id="sup-integrations-overview-api-key-generate-role-scope" name="sup-integrations-overview-api-key-generate-role-scope"
                value={roleScope}
                onChange={(e) => setRoleScope(e.target.value)}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="Platform Developer">Platform Developer (Standard)</option>
                <option value="SuperAdmin System Daemon">SuperAdmin System Daemon (Full Access)</option>
                <option value="Read-Only Reporting Agent">Read-Only Reporting Agent</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-text-primary mb-1">
                Rate Limit (Requests / Min)
              </label>
              <input id="sup-integrations-overview-api-key-generate-rate-limit-rpm" name="sup-integrations-overview-api-key-generate-rate-limit-rpm"
                type="text"
                inputMode="numeric"
                required
                aria-invalid={Boolean(rateLimitError)}
                value={rateLimitRpm}
                onChange={(e) => {
                  setRateLimitRpm(e.target.value.replace(/[^0-9]/g, ''));
                  setRateLimitError(null);
                }}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {rateLimitError && (
                <p role="alert" className="mt-1 text-xs text-danger-text">{rateLimitError}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block font-medium text-text-primary mb-1">
              Restricted IP Allowlist (CIDR or IPv4)
            </label>
            <div className="flex gap-2 mb-2">
              <input id="sup-integrations-overview-api-key-generate-new-ip-input" name="sup-integrations-overview-api-key-generate-new-ip-input" maxLength={100}
                type="text"
                value={newIpInput}
                onChange={(e) => setNewIpInput(e.target.value)}
                placeholder="e.g. 192.168.1.100/32"
                className="flex-1 font-mono rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <button
                type="button"
                onClick={handleAddIp}
                className="px-3 py-1.5 rounded-xl border border-border bg-surface text-text-primary font-semibold hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
              >
                Add IP
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-6">
              {ipList.map((ip) => (
                <span
                  key={ip}
                  className="rounded-lg bg-surface border border-border px-2 py-0.5 text-xs font-mono text-text-primary flex items-center gap-1.5"
                >
                  {ip}
                  <button
                    type="button"
                    onClick={() => handleRemoveIp(ip)}
                    aria-label={`Remove IP ${ip}`}
                    className="text-text-secondary hover:text-danger-text cursor-pointer p-0.5"
                  >
                    ×
                  </button>
                </span>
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
              disabled={isGenerating}
              className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-1.5 font-semibold text-on-primary cursor-pointer min-w-36 justify-center shadow-card motion-safe:transition-colors"
            >
              {isGenerating ? <Loader2 size={13} className="motion-safe:animate-spin" /> : <Plus size={13} />}
              <span>Generate API Key</span>
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
};
