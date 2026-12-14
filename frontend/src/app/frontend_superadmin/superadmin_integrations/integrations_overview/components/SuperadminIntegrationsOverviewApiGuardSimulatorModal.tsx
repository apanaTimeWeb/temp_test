// RESPONSIBILITY: Developer and SuperAdmin API Guard Simulator demonstrating Zero-Trust API gatekeeping, rate-limiting, and HTTP 403/429 enforcement.
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Terminal, Play, CheckCircle2, Copy } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface ApiGuardSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const API_ENDPOINTS = [
  { path: '/api/v1/integrations/gateways/ping', name: 'Gateway Health Probe', method: 'GET' },
  { path: '/api/v1/integrations/webhooks/dispatch', name: 'Webhook Event Dispatch', method: 'POST' },
  { path: '/api/v1/integrations/api-keys/validate', name: 'API Key & Token Validator', method: 'POST' },
  { path: '/api/v1/integrations/rate-limits/check', name: 'Rate Limiter Token Bucket', method: 'GET' },
  { path: '/api/v1/tenants/modules/guard', name: 'Zero-Trust Module Guard', method: 'POST' },
  { path: '/api/v1/finance/payments/collect', name: 'Payment Gateway Execution', method: 'POST' },
] as const;

type ProbeScenario = 'authorized' | 'feature_disabled' | 'rate_limit' | 'unauthorized' | 'ip_restricted';
type HttpMethod = 'POST' | 'GET' | 'PUT' | 'DELETE';

interface ApiGuardSimulationResult {
  status: number;
  allowed: boolean;
  latencyMs: number;
  curlCommand: string;
  requestHeaders: Record<string, string>;
  responsePayload: Record<string, unknown>;
}

function buildSimulationResponse(scenario: ProbeScenario, endpoint: string, tenant: string, method: string): ApiGuardSimulationResult {
  const isOk = scenario === 'authorized';
  const status = isOk ? 200 : scenario === 'feature_disabled' ? 403 : scenario === 'rate_limit' ? 429 : scenario === 'ip_restricted' ? 403 : 401;
  const domain = `${tenant.toLowerCase().replace(/\s+/g, '-')}.libraryos.app`;
  const curlCommand = `curl -X ${method} "https://api.libraryos.app${endpoint}" \\\n  -H "Authorization: Bearer sa_live_${scenario === 'unauthorized' ? 'expired' : 'valid_token'}" \\\n  -H "X-Tenant-Domain: ${domain}" \\\n  -H "Content-Type: application/json"`;

  const requestHeaders = {
    'Authorization': `Bearer sa_live_${scenario === 'unauthorized' ? 'expired' : 'valid_token'}`,
    'X-Tenant-Domain': domain,
    'X-Enforcement-Layer': 'PlatformZeroTrustGatekeeper',
  };

  const payloads: Record<ProbeScenario, Record<string, unknown>> = {
    authorized: { success: true, statusCode: 200, message: `Authorized. Endpoint [${endpoint}] executed successfully.`, tenant, verdict: 'ALLOW' },
    feature_disabled: { success: false, statusCode: 403, errorCode: 'FEATURE_DISABLED', error: 'Feature Disabled', message: `Target feature disabled for "${tenant}".`, verdict: 'KILLSWITCH' },
    rate_limit: { success: false, statusCode: 429, errorCode: 'RATE_LIMIT_EXCEEDED', error: 'Too Many Requests', message: 'Quota of 120 RPM exceeded.', retryAfter: 42 },
    ip_restricted: { success: false, statusCode: 403, errorCode: 'IP_FIREWALL_BLOCK', error: 'Forbidden Client IP', message: 'Client IP is not permitted.' },
    unauthorized: { success: false, statusCode: 401, errorCode: 'INVALID_API_KEY', error: 'Unauthorized Access', message: 'API key is invalid or expired.' },
  };

  return { status, allowed: isOk, latencyMs: isOk ? 28 : 9, curlCommand, requestHeaders, responsePayload: payloads[scenario] };
}

export const SuperadminIntegrationsOverviewApiGuardSimulatorModal: React.FC<ApiGuardSimulatorModalProps> = ({ isOpen, onClose }) => {
  useModalScrollLock(isOpen);
  const [selectedEndpoint, setSelectedEndpoint] = useState<string>(API_ENDPOINTS[0].path);
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [scenario, setScenario] = useState<ProbeScenario>('authorized');
  const [tenantName, setTenantName] = useState<string>('Patna Central Reading Rooms');
  const [activeTab, setActiveTab] = useState<'response' | 'curl' | 'headers'>('response');
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [simulationResult, setSimulationResult] = useState<ApiGuardSimulationResult | null>(null);
  const copyCurlTimerRef = useRef<number | null>(null);
  const copyPayloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && isOpen) onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (copyCurlTimerRef.current !== null) window.clearTimeout(copyCurlTimerRef.current);
      if (copyPayloadTimerRef.current !== null) window.clearTimeout(copyPayloadTimerRef.current);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRunSimulation = () => {
    setSimulationResult(buildSimulationResponse(scenario, selectedEndpoint, tenantName, method));
  };

  const copy = (text: string, isCurl: boolean) => {
    navigator.clipboard.writeText(text);
    if (isCurl) {
      setCopiedCurl(true);
      if (copyCurlTimerRef.current !== null) window.clearTimeout(copyCurlTimerRef.current);
      copyCurlTimerRef.current = window.setTimeout(() => setCopiedCurl(false), 2000);
    } else {
      setCopiedPayload(true);
      if (copyPayloadTimerRef.current !== null) window.clearTimeout(copyPayloadTimerRef.current);
      copyPayloadTimerRef.current = window.setTimeout(() => setCopiedPayload(false), 2000);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog flex flex-col max-h-[90vh] motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text"><Terminal size={20} /></span>
            <div>
              <h2 className="text-base font-bold text-text-primary flex flex-wrap items-center gap-2">API Guard & Gatekeeper Simulator <span className="text-xs px-2 py-0.5 rounded-full bg-info-bg text-info-text font-bold uppercase border border-border">Developer Sandbox</span></h2>
              <p className="text-xs text-text-secondary">Simulate API invocations, rate limits, and Zero-Trust policy gatekeeping (HTTP 200 / 403 / 429).</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="p-4 rounded-2xl border border-border bg-surface space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-text-secondary text-xs font-bold block mb-1">Target Tenant:</label>
                <input maxLength={100} type="text" value={tenantName} onChange={(e) => setTenantName(e.target.value)} className="w-full px-3 py-1.5 rounded-xl border border-border bg-input text-text-primary text-xs focus:outline-hidden focus:ring-2 focus:ring-focus-ring" />
              </div>
              <div>
                <label className="text-text-secondary text-xs font-bold block mb-1">Simulation Scenario:</label>
                <select value={scenario} onChange={(e) => { setScenario(e.target.value as ProbeScenario); setSimulationResult(null); }} className="w-full px-3 py-1.5 rounded-xl border border-border bg-input text-info-text font-semibold text-xs focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  <option value="authorized">Authorized Request (200 OK)</option>
                  <option value="feature_disabled">Feature/Module Disabled (403 Forbidden)</option>
                  <option value="rate_limit">Rate Limit Exceeded (429 Too Many Requests)</option>
                  <option value="ip_restricted">IP Firewall Denied (403 Forbidden)</option>
                  <option value="unauthorized">Invalid / Revoked Key (401 Unauthorized)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-text-secondary text-xs font-bold block mb-1">Probe Endpoint & Method:</label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)} className="w-full sm:w-24 px-2.5 py-2 text-xs font-mono font-bold rounded-xl border border-border bg-input text-info-text focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <select value={selectedEndpoint} onChange={(e) => { setSelectedEndpoint(e.target.value); setSimulationResult(null); }} className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-border bg-input text-info-text focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  {API_ENDPOINTS.map((ep) => (<option key={ep.path} value={ep.path}>{ep.name} ({ep.path})</option>))}
                </select>
                <button type="button" onClick={handleRunSimulation} className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 motion-safe:transition-all shadow-card shrink-0 cursor-pointer motion-safe:active:scale-95">
                  <Play size={14} /><span>Send Request</span>
                </button>
              </div>
            </div>
          </div>

          {simulationResult && (
            <div className="space-y-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-bold border border-border ${simulationResult.status === 200 ? 'bg-success-bg text-success-text' : simulationResult.status === 429 ? 'bg-warning-bg text-warning-text' : 'bg-danger-bg text-danger-text'}`}>
                    HTTP {simulationResult.status} {simulationResult.status === 200 ? 'OK' : simulationResult.status === 429 ? 'RATE LIMITED' : 'REJECTED'}
                  </span>
                  <span className="text-xs text-text-secondary font-mono">{simulationResult.latencyMs}ms</span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  {(['response', 'curl', 'headers'] as const).map((tab) => (
                    <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${activeTab === tab ? 'bg-surface text-text-primary border border-border' : 'text-text-secondary hover:text-text-primary'}`}>
                      {tab === 'response' ? 'Response Body' : tab === 'curl' ? 'cURL Command' : 'Request Headers'}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'response' && (
                <div className="relative">
                  <button type="button" onClick={() => copy(JSON.stringify(simulationResult.responsePayload, null, 2), false)} className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-card border border-border hover:bg-surface-hover text-xs text-text-primary flex items-center gap-1 cursor-pointer">
                    {copiedPayload ? <CheckCircle2 size={12} className="text-success-text" /> : <Copy size={12} />}<span>{copiedPayload ? 'Copied' : 'Copy'}</span>
                  </button>
                  <pre className="p-4 rounded-2xl border border-border bg-surface text-text-primary text-xs font-mono overflow-x-auto max-h-52">{JSON.stringify(simulationResult.responsePayload, null, 2)}</pre>
                </div>
              )}
              {activeTab === 'curl' && (
                <div className="relative">
                  <button type="button" onClick={() => copy(simulationResult.curlCommand ?? '', true)} className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-card border border-border hover:bg-surface-hover text-xs text-text-primary flex items-center gap-1 cursor-pointer">
                    {copiedCurl ? <CheckCircle2 size={12} className="text-success-text" /> : <Copy size={12} />}<span>{copiedCurl ? 'Copied' : 'Copy'}</span>
                  </button>
                  <pre className="p-4 rounded-2xl border border-border bg-surface text-info-text text-xs font-mono overflow-x-auto max-h-52 whitespace-pre-wrap">{simulationResult.curlCommand}</pre>
                </div>
              )}
              {activeTab === 'headers' && (
                <pre className="p-4 rounded-2xl border border-border bg-surface text-text-secondary text-xs font-mono overflow-x-auto max-h-52">{JSON.stringify(simulationResult.requestHeaders, null, 2)}</pre>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs text-text-secondary">Enforced by <code className="text-info-text">PlatformZeroTrustGatekeeper</code> at API gateway edge.</p>
          <button type="button" onClick={onClose} className="w-full sm:w-auto px-4 py-2 rounded-xl border border-border bg-card text-text-primary text-xs font-semibold hover:bg-surface-hover cursor-pointer">Close</button>
        </div>
      </div>
    </div>
  );
};
export default SuperadminIntegrationsOverviewApiGuardSimulatorModal;
