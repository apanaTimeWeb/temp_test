// RESPONSIBILITY: Developer and SuperAdmin API Guard Verifier evaluating Zero-Trust API gatekeeping against live PostgreSQL tenant state.
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { StatusCodes } from 'http-status-codes';
import { X, Terminal, Play, CheckCircle2, Copy, Loader2 } from 'lucide-react';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { API_GUARD_PROBE_TARGETS } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/constants/superadmin_integrations_overview.constants';
import {
  useSuperadminIntegrationsApiGuardProbe,
  type HttpMethod,
  type ProbeScenario,
} from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/hooks/useSuperadminIntegrationsApiGuardProbe';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface ApiGuardSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SuperadminIntegrationsOverviewApiGuardSimulatorModal: React.FC<ApiGuardSimulatorModalProps> = ({ isOpen, onClose }) => {
  useModalScrollLock(isOpen);
  const [selectedEndpoint, setSelectedEndpoint] = useState<string>(API_GUARD_PROBE_TARGETS[0].path);
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [scenario, setScenario] = useState<ProbeScenario>('authorized');
  const [activeTab, setActiveTab] = useState<'response' | 'curl' | 'headers'>('response');
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const copyCurlTimerRef = useRef<number | null>(null);
  const copyPayloadTimerRef = useRef<number | null>(null);

  const {
    libraries,
    isLoadingLibraries,
    librariesError,
    selectedLibraryId,
    setSelectedLibraryId,
    runProbe,
    resetProbeResult,
    isProbing,
    probeError,
    simulationResult,
  } = useSuperadminIntegrationsApiGuardProbe(isOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && isOpen) onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (copyCurlTimerRef.current !== null) window.clearTimeout(copyCurlTimerRef.current);
      if (copyPayloadTimerRef.current !== null) window.clearTimeout(copyPayloadTimerRef.current);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
    <ModalPortal><div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog flex flex-col max-h-[90vh] overflow-hidden motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text"><Terminal size={20} /></span>
            <div>
              <h2 className="text-base font-bold text-text-primary flex flex-wrap items-center gap-2">API Guard &amp; Gatekeeper Verifier <span className="text-xs px-2 py-0.5 rounded-full bg-info-bg text-info-text font-bold uppercase border border-border">Live Policy Probe</span></h2>
              <p className="text-xs text-text-secondary">Verify live API entitlements, rate limits, and Zero-Trust gatekeeping against PostgreSQL (HTTP 200 / 403 / 429).</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {librariesError && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              {librariesError}
            </div>
          )}

          <div className="p-4 rounded-2xl border border-border bg-surface space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-text-secondary text-xs font-bold block mb-1">Target Tenant:</label>
                <select id="sup-integrations-overview-api-guard-simula-selected-library-id" name="sup-integrations-overview-api-guard-simula-selected-library-id"
                  aria-label="Target Tenant"
                  value={selectedLibraryId}
                  onChange={(e) => { setSelectedLibraryId(e.target.value); resetProbeResult(); }}
                  disabled={isLoadingLibraries || libraries.length === 0}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-input text-text-primary text-xs focus:outline-hidden focus:ring-2 focus:ring-focus-ring disabled:opacity-60"
                >
                  {libraries.length === 0 ? (
                    <option value="">{isLoadingLibraries ? 'Loading libraries...' : 'No registered libraries'}</option>
                  ) : (
                    libraries.map((lib) => (
                      <option key={lib.id} value={lib.id}>
                        {lib.name}{lib.code ? ` (${lib.code})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="text-text-secondary text-xs font-bold block mb-1">Policy Scenario:</label>
                <select id="sup-integrations-overview-api-guard-simula-scenario" name="sup-integrations-overview-api-guard-simula-scenario" value={scenario} onChange={(e) => { setScenario(e.target.value as ProbeScenario); resetProbeResult(); }} className="w-full px-3 py-1.5 rounded-xl border border-border bg-input text-info-text font-semibold text-xs focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  <option value="authorized">Authorized Request (200 OK)</option>
                  <option value="feature_disabled">Feature/Module Disabled (403 Forbidden)</option>
                  <option value="rate_limit">Rate Limit Exceeded (429 Too Many Requests)</option>
                  <option value="ip_restricted">IP Firewall Denied (403 Forbidden)</option>
                  <option value="unauthorized">Invalid / Revoked Key (401 Unauthorized)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-text-secondary text-xs font-bold block mb-1">Probe Endpoint &amp; Method:</label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select id="sup-integrations-overview-api-guard-simula-method" name="sup-integrations-overview-api-guard-simula-method" value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)} className="w-full sm:w-24 px-2.5 py-2 text-xs font-mono font-bold rounded-xl border border-border bg-input text-info-text focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <select id="sup-integrations-overview-api-guard-simula-selected-endpoint" name="sup-integrations-overview-api-guard-simula-selected-endpoint" value={selectedEndpoint} onChange={(e) => { setSelectedEndpoint(e.target.value); resetProbeResult(); }} className="w-full min-w-0 flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-border bg-input text-info-text focus:outline-hidden focus:ring-2 focus:ring-focus-ring">
                  {API_GUARD_PROBE_TARGETS.map((ep) => (<option key={ep.path} value={ep.path}>{ep.name} ({ep.path})</option>))}
                </select>
                <button
                  type="button"
                  onClick={() => runProbe({ endpoint: selectedEndpoint, method, scenario })}
                  disabled={isProbing || !selectedLibraryId}
                  className="min-h-11 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 motion-safe:transition-all shadow-card shrink-0 cursor-pointer motion-safe:active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isProbing ? <Loader2 size={14} className="motion-safe:animate-spin" /> : <Play size={14} />}
                  <span>{isProbing ? 'Evaluating...' : 'Send Request'}</span>
                </button>
              </div>
            </div>
          </div>

          {probeError && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              {probeError}
            </div>
          )}

          {simulationResult && (
            <div className="space-y-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-bold border border-border ${simulationResult.status === StatusCodes.OK ? 'bg-success-bg text-success-text' : simulationResult.status === StatusCodes.TOO_MANY_REQUESTS ? 'bg-warning-bg text-warning-text' : 'bg-danger-bg text-danger-text'}`}>
                    HTTP {simulationResult.status} {simulationResult.status === StatusCodes.OK ? 'OK' : simulationResult.status === StatusCodes.TOO_MANY_REQUESTS ? 'RATE LIMITED' : 'REJECTED'}
                  </span>
                  <span className="text-xs text-text-secondary font-mono">{simulationResult.latencyMs}ms</span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  {(['response', 'curl', 'headers'] as const).map((tab) => (
                    <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`min-h-11 px-2.5 py-1 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer ${activeTab === tab ? 'bg-surface text-text-primary border border-border' : 'text-text-secondary hover:text-text-primary'}`}>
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
          <button type="button" onClick={onClose} className="min-h-11 w-full sm:w-auto px-4 py-2 rounded-xl border border-border bg-card text-text-primary text-xs font-semibold hover:bg-surface-hover cursor-pointer">Close</button>
        </div>
      </div>
    </div></ModalPortal>
  );
};
export default SuperadminIntegrationsOverviewApiGuardSimulatorModal;
