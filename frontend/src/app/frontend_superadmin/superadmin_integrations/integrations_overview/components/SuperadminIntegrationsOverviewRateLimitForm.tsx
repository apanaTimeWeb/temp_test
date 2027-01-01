// components/SuperadminIntegrationsOverviewRateLimitForm.tsx
// RESPONSIBILITY: Configure global API usage quotas, rate limits (RPM/daily/burst), and IP allowlisting.
// DATA FLOW: RateLimitPolicy -> SuperadminIntegrationsOverviewRateLimitForm -> onSaveRateLimits.
'use client';

import { Gauge, Loader2, Lock, Save, Shield } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { RateLimitPolicy } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/types/superadmin_integrations_overview.types';
import { RateLimitPolicyFormSchema } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/schemas/superadmin_integrations_overview.schema';

interface SuperadminIntegrationsOverviewRateLimitFormProps {
  rateLimits?: RateLimitPolicy | null;
  onSaveRateLimits: (payload: RateLimitPolicy) => void;
  isSavingLimits?: boolean;
}

export const SuperadminIntegrationsOverviewRateLimitForm: React.FC<
  SuperadminIntegrationsOverviewRateLimitFormProps
> = ({ rateLimits, onSaveRateLimits, isSavingLimits = false }) => {
  const [rpm, setRpm] = useState(String(rateLimits?.requestsPerMinute ?? 0));
  const [dailyQuota, setDailyQuota] = useState(String(rateLimits?.dailyQuota ?? 0));
  const [burstLimit, setBurstLimit] = useState(String(rateLimits?.burstLimit ?? 0));
  const [enforceIp, setEnforceIp] = useState(rateLimits?.enforceIpAllowlist ?? false);
  const [globalIps, setGlobalIps] = useState<string[]>(rateLimits?.globalIpAllowlist ?? []);
  const [newGlobalIp, setNewGlobalIp] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (rateLimits) {
      setRpm(String(rateLimits.requestsPerMinute ?? 0));
      setDailyQuota(String(rateLimits.dailyQuota ?? 0));
      setBurstLimit(String(rateLimits.burstLimit ?? 0));
      setEnforceIp(Boolean(rateLimits.enforceIpAllowlist));
      setGlobalIps(Array.isArray(rateLimits.globalIpAllowlist) ? rateLimits.globalIpAllowlist : []);
    }
  }, [rateLimits]);

  const handleAddGlobalIp = () => {
    if (newGlobalIp.trim() && !globalIps.includes(newGlobalIp.trim())) {
      setGlobalIps([...globalIps, newGlobalIp.trim()]);
      setNewGlobalIp('');
    }
  };

  const handleRemoveGlobalIp = (ip: string) => {
    setGlobalIps(globalIps.filter((item) => item !== ip));
  };

  const handleSaveLimitsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (rpm === '' || dailyQuota === '' || burstLimit === '') {
      setFormError('Please enter valid numeric values for RPM, Daily Quota, and Burst Capacity.');
      return;
    }
    const parsed = RateLimitPolicyFormSchema.safeParse({
      requestsPerMinute: Number(rpm),
      dailyQuota: Number(dailyQuota),
      burstLimit: Number(burstLimit),
      enforceIpAllowlist: enforceIp,
      globalIpAllowlist: globalIps,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid rate-limit policy values.');
      return;
    }
    onSaveRateLimits(parsed.data);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-card">
      {formError && (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
          {formError}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
        <div>
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Gauge size={16} className="text-purple-text" />
            API Usage Quotas, Rate Limits & IP Allowlisting
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Enforces perimeter rate limits, token bucket burst capacities, and CIDR subnet firewalls
          </p>
        </div>
        <span className="text-xs font-mono px-2.5 py-0.5 rounded-full border border-border bg-purple-bg text-purple-text font-semibold flex items-center gap-1 shrink-0 self-start sm:self-auto">
          <Shield size={11} /> WAF Protected
        </span>
      </div>

      <form onSubmit={handleSaveLimitsSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
            <label className="block font-semibold text-text-primary">Requests Per Minute (RPM)</label>
            <input id="sup-integrations-overview-rate-limit-form-rpm" name="sup-integrations-overview-rate-limit-form-rpm"
              type="text"
              inputMode="numeric"
              required
              value={rpm}
              onChange={(e) => setRpm(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full font-mono rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <span className="text-xs text-text-secondary block">
              Global limit per tenant or developer token
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
            <label className="block font-semibold text-text-primary">Daily Request Quota</label>
            <input id="sup-integrations-overview-rate-limit-form-daily-quota" name="sup-integrations-overview-rate-limit-form-daily-quota"
              type="text"
              inputMode="numeric"
              required
              value={dailyQuota}
              onChange={(e) => setDailyQuota(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full font-mono rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <span className="text-xs text-text-secondary block">
              24-hour rolling window quota cap
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5">
            <label className="block font-semibold text-text-primary">Burst Capacity</label>
            <input id="sup-integrations-overview-rate-limit-form-burst-limit" name="sup-integrations-overview-rate-limit-form-burst-limit"
              type="text"
              inputMode="numeric"
              required
              value={burstLimit}
              onChange={(e) => setBurstLimit(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full font-mono rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <span className="text-xs text-text-secondary block">
              Token bucket buffer for concurrent spikes
            </span>
          </div>
        </div>

        {/* Global IP Allowlist */}
        <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-semibold text-text-primary flex items-center gap-1.5">
              <Lock size={12} className="text-purple-text" />
              Global Platform IP Firewall Allowlist
            </span>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
              <input id="sup-integrations-overview-rate-limit-form-checkbox" name="sup-integrations-overview-rate-limit-form-checkbox"
                type="checkbox"
                checked={enforceIp}
                onChange={(e) => setEnforceIp(e.target.checked)}
                className="rounded border-border bg-input text-primary-text focus:ring-focus-ring"
              />
              <span className="font-medium text-text-primary">Enforce Subnet Filtering</span>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input id="sup-integrations-overview-rate-limit-form-new-global-ip" name="sup-integrations-overview-rate-limit-form-new-global-ip" maxLength={100}
              type="text"
              value={newGlobalIp}
              onChange={(e) => setNewGlobalIp(e.target.value)}
              placeholder="e.g. 10.0.0.0/16 or 203.0.113.195/32"
              className="flex-1 font-mono rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            <button
              type="button"
              onClick={handleAddGlobalIp}
              className="px-3.5 py-1.5 rounded-xl border border-border bg-card font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors"
            >
              Add Subnet
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-6">
            {globalIps.map((ip) => (
              <span
                key={ip}
                className="rounded-lg bg-card border border-border px-2 py-0.5 text-xs font-mono text-text-primary flex items-center gap-1.5"
              >
                {ip}
                <button
                  type="button"
                  onClick={() => handleRemoveGlobalIp(ip)}
                  aria-label={`Remove subnet ${ip}`}
                  className="text-text-secondary hover:text-danger-text cursor-pointer motion-safe:transition-colors p-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSavingLimits}
            className="w-full sm:w-auto inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 font-semibold text-xs text-on-primary cursor-pointer min-w-36 justify-center shadow-card motion-safe:transition-colors"
          >
            {isSavingLimits ? <Loader2 size={13} className="motion-safe:animate-spin" /> : <Save size={13} />}
            <span>Save Policy Rules</span>
          </button>
        </div>
      </form>
    </div>
  );
};
