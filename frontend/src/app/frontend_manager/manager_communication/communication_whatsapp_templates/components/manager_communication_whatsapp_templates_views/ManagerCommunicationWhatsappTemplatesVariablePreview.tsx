'use client';

import { TOKEN_BADGE_MAP } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import { ManagerCommunicationWhatsappTemplatesCustomPersonaCard } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesCustomPersonaCard';
import { ManagerCommunicationWhatsappTemplatesPreviewDiagnostics } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPreviewDiagnostics';
import {
  createDefaultCustomProfile,
  DEFAULT_SAMPLE_PROFILES,
  KNOWN_VARIABLE_ALIASES,
  STANDARD_VARIABLES,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesPreviewConstants';
import type {
  StudentSampleProfile,
  VariableDiagnostics,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import {
  analyzeVariables,
  renderTemplatePreviewText,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesPreviewHelpers';
import { AlertCircle, AlertTriangle, Check, CheckCheck, CheckCircle2, Copy, Eye, SlidersHorizontal, User } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export { DEFAULT_SAMPLE_PROFILES, KNOWN_VARIABLE_ALIASES, STANDARD_VARIABLES, analyzeVariables };
export type { StudentSampleProfile, VariableDiagnostics };

export interface ManagerCommunicationWhatsappTemplatesVariablePreviewProps {
  body: string;
  onUpdateBody?: (newBody: string) => void;
  className?: string;
}

export const ManagerCommunicationWhatsappTemplatesVariablePreview: React.FC<
  ManagerCommunicationWhatsappTemplatesVariablePreviewProps
> = ({ body, onUpdateBody, className = '' }) => {
  const [selectedProfileId, setSelectedProfileId] = useState<string>('rahul');
  const [highlightVariables, setHighlightVariables] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [showCustomInputs, setShowCustomInputs] = useState<boolean>(false);
  const [customProfile, setCustomProfile] = useState<StudentSampleProfile>(() => createDefaultCustomProfile());
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const activeProfile = useMemo(() => {
    if (selectedProfileId === 'custom') return customProfile;
    return DEFAULT_SAMPLE_PROFILES.find((p) => p.id === selectedProfileId) || DEFAULT_SAMPLE_PROFILES[0];
  }, [selectedProfileId, customProfile]);

  const diagnostics = useMemo(() => analyzeVariables(body), [body]);
  const renderedText = useMemo(() => renderTemplatePreviewText(body, activeProfile), [body, activeProfile]);

  const handleFixAliases = () => {
    if (!onUpdateBody || diagnostics.aliasTokens.length === 0) return;
    let nextBody = body;
    diagnostics.aliasTokens.forEach(({ token, suggested }) => {
      nextBody = nextBody.replaceAll(token, suggested);
    });
    onUpdateBody(nextBody);
    toast.success(`Fixed ${diagnostics.aliasTokens.length} non-standard variable(s) to canonical tags!`, {
      id: 'manager-wa-tpl-fix-aliases',
    });
  };

  const handleCopyPreview = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(renderedText);
      setCopied(true);
      toast.success('Live preview message copied to clipboard!', { id: 'manager-wa-tpl-copy-preview' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2500);
    }
  };

  const renderHighlightedContent = () => {
    if (!highlightVariables) {
      return (
        <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed select-text font-normal">
          {renderedText}
        </p>
      );
    }
    const parts = body.split(/({[a-zA-Z0-9_]+})/g);
    const seen = new Map<string, number>();
    return (
      <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed select-text font-normal">
        {parts.map((part) => {
          const count = (seen.get(part) || 0) + 1;
          seen.set(part, count);
          const stableKey = `${part}-${count}`;
          if (!part.startsWith('{') || !part.endsWith('}')) {
            return <React.Fragment key={stableKey}>{part}</React.Fragment>;
          }
          const standard = KNOWN_VARIABLE_ALIASES[part] || part;
          const mapped = TOKEN_BADGE_MAP[standard];
          const val = mapped ? activeProfile[mapped.field] : part;
          const badgeColor = mapped ? mapped.badgeColor : 'bg-danger-bg text-danger border-danger';
          return (
            <span
              key={stableKey}
              className={`inline-block px-1.5 py-0.2 rounded font-semibold border ${badgeColor} motion-safe:transition-all shadow-2xs mx-0.5`}
              title={`Source Variable: ${part}`}
            >
              {val}
            </span>
          );
        })}
      </p>
    );
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-text-secondary" id="manager-whatsapp-template-preview-label">
              Live Student Variable Preview
            </p>
            {diagnostics.isAllValid ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-micro font-semibold bg-success-bg text-success border border-success">
                <CheckCircle2 size={11} />
                Variables OK
              </span>
            ) : diagnostics.aliasTokens.length > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-micro font-semibold bg-warning-bg text-warning border border-warning">
                <AlertTriangle size={11} />
                Non-Standard Variable
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-micro font-semibold bg-danger-bg text-danger border border-danger">
                <AlertCircle size={11} />
                Unknown Variable
              </span>
            )}
          </div>
          <p className="text-micro text-text-secondary mt-0.5">Real look as received on student&apos;s WhatsApp with live data</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setHighlightVariables(!highlightVariables)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer ${
              highlightVariables ? 'bg-primary text-on-primary border-primary' : 'bg-card hover:bg-surface-hover text-text-secondary border-border'
            }`}
            title="Toggle variable replacement highlighting"
          >
            <Eye size={12} />
            <span>{highlightVariables ? 'Realistic View' : 'Highlight Variables'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyPreview}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-card hover:bg-surface-hover text-text-secondary border border-border motion-safe:transition-colors cursor-pointer"
            title="Copy rendered message"
          >
            {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 scrollbar-thin">
        <span className="text-micro font-medium text-text-secondary shrink-0 flex items-center gap-1">
          <User size={12} />
          <span>Student Persona:</span>
        </span>
        {DEFAULT_SAMPLE_PROFILES.map((profile) => {
          const isSelected = selectedProfileId === profile.id;
          return (
            <button
              type="button"
              key={profile.id}
              onClick={() => {
                setSelectedProfileId(profile.id);
                setShowCustomInputs(false);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border motion-safe:transition-all cursor-pointer ${
                isSelected ? 'bg-success-bg text-success border-success shadow-xs' : 'bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover border-border'
              }`}
            >
              <span>{profile.name}</span>
              <span className="text-micro opacity-70">({profile.amount})</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setSelectedProfileId('custom');
            setShowCustomInputs(true);
          }}
          className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border motion-safe:transition-all cursor-pointer ${
            selectedProfileId === 'custom' ? 'bg-info-bg text-info border-info shadow-xs' : 'bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover border-border'
          }`}
        >
          <SlidersHorizontal size={12} />
          <span>Custom Student Data</span>
        </button>
      </div>

      <ManagerCommunicationWhatsappTemplatesPreviewDiagnostics
        diagnostics={diagnostics}
        onFixAliases={handleFixAliases}
        showFixButton={Boolean(onUpdateBody)}
      />

      {selectedProfileId === 'custom' && showCustomInputs && (
        <ManagerCommunicationWhatsappTemplatesCustomPersonaCard customProfile={customProfile} setCustomProfile={setCustomProfile} />
      )}

      <div className="rounded-2xl border border-border mwt-wa-canvas overflow-hidden shadow-md">
        <div className="mwt-wa-header px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-success flex items-center justify-center text-on-success font-bold text-xs shadow-xs">
              LO
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-semibold text-text-primary">Library OS Official</span>
                <span className="w-3.5 h-3.5 rounded-full bg-success text-on-success flex items-center justify-center text-micro font-bold" title="Verified Business">
                  ✓
                </span>
              </div>
              <p className="text-micro text-text-secondary">
                Official Business Account • Preview for: {activeProfile.name} ({activeProfile.seat})
              </p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <span className="text-micro text-success font-mono bg-success-bg px-2 py-0.5 rounded border border-success">
              {renderedText.length} chars • {renderedText.split(/\s+/).filter(Boolean).length} words
            </span>
          </div>
        </div>

        <div className="p-3 sm:p-5 md:p-6 mwt-wa-canvas min-h-[140px] sm:min-h-[160px] flex flex-col justify-end">
          <div className="max-w-[92%] sm:max-w-md ml-auto mwt-wa-bubble p-3 sm:p-4 rounded-2xl rounded-tr-xs shadow-md space-y-1.5 border">
            {renderHighlightedContent()}
            <div className="flex items-center justify-end gap-1 text-micro mwt-wa-meta pt-0.5">
              <span>Today, 10:45 AM</span>
              <CheckCheck size={14} className="mwt-wa-read-icon" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
