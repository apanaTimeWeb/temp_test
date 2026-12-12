// components/SuperadminIntegrationsOverviewApiKeyGenerateModal.tsx
// RESPONSIBILITY: Modal for generating a new machine-to-machine API key with permissions and rate limits.
// DATA FLOW: Form inputs -> SuperadminIntegrationsOverviewApiKeyGenerateModal -> onCreateKey.
'use client';

import { Loader2, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import type { ApiKeyCreatePayload } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';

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
  const [rateLimitRpm, setRateLimitRpm] = useState(300);
  const [newIpInput, setNewIpInput] = useState('');
  const [ipList, setIpList] = useState<string[]>(['10.0.0.0/16']);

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
    onCreateKey({
      name: keyName.trim(),
      roleScope,
      ipAllowlist: ipList,
      rateLimitRpm,
    });
    setKeyName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-white dark:from-[#0c102b] via-white dark:via-[#090d24] to-slate-50 dark:to-[#050714] p-6 shadow-2xl text-text-primary motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20">
          <h3 id="api-key-modal-title" className="text-sm font-bold text-text-primary">
            Generate New Platform API Key
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-600 dark:text-slate-400 hover:text-text-primary cursor-pointer motion-safe:transition-colors p-1"
            title="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Key Name / Client Identifier
            </label>
            <input maxLength={100}
              type="text"
              required
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="e.g. Accounting Daemon, Mobile Sync Service"
              className="w-full rounded-xl border border-indigo-500/25 bg-slate-50/80 dark:bg-slate-950/80 px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 shadow-inner"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Role & Permission Scope</label>
              <select
                value={roleScope}
                onChange={(e) => setRoleScope(e.target.value)}
                className="w-full rounded-xl border border-indigo-500/25 bg-slate-50/80 dark:bg-slate-950/80 px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 shadow-inner"
              >
                <option value="Platform Developer" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Platform Developer (Standard)</option>
                <option value="SuperAdmin System Daemon" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">SuperAdmin System Daemon (Full Access)</option>
                <option value="Read-Only Reporting Agent" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">Read-Only Reporting Agent</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Rate Limit (Requests / Min)
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={rateLimitRpm}
                onChange={(e) => setRateLimitRpm(Number(e.target.value))}
                className="w-full rounded-xl border border-indigo-500/25 bg-slate-50/80 dark:bg-slate-950/80 px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 shadow-inner"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Restricted IP Allowlist (CIDR or IPv4)
            </label>
            <div className="flex gap-2 mb-2">
              <input maxLength={100}
                type="text"
                value={newIpInput}
                onChange={(e) => setNewIpInput(e.target.value)}
                placeholder="e.g. 192.168.1.100/32"
                className="flex-1 font-mono rounded-xl border border-indigo-500/25 bg-slate-50/80 dark:bg-slate-950/80 px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 shadow-inner"
              />
              <button
                type="button"
                onClick={handleAddIp}
                className="px-3 py-1.5 rounded-xl border border-indigo-500/20 bg-slate-100/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer motion-safe:transition-colors shadow-xs"
              >
                Add IP
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-6">
              {ipList.map((ip) => (
                <span
                  key={ip}
                  className="rounded-lg bg-white dark:bg-slate-900 border border-indigo-500/20 px-2 py-0.5 text-[11px] font-mono text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
                >
                  {ip}
                  <button
                    type="button"
                    onClick={() => handleRemoveIp(ip)}
                    className="text-slate-600 dark:text-slate-400 hover:text-rose-400 cursor-pointer p-0.5"
                  >
                    Ã—
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-indigo-500/20 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-indigo-500/20 bg-slate-100/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer motion-safe:transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 px-4 py-1.5 font-semibold text-white cursor-pointer min-w-36 justify-center shadow-md shadow-indigo-500/25 motion-safe:transition-opacity"
            >
              {isGenerating ? <Loader2 size={13} className="motion-safe:animate-spin" /> : <Plus size={13} />}
              <span>Generate API Key</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
