'use client';
// RESPONSIBILITY: Accessible localized WhatsApp live variable preview with diagnostics, persona switching, and safe copy.

import { TOKEN_BADGE_MAP } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import { ManagerCommunicationWhatsappTemplatesCustomPersonaCard } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesCustomPersonaCard';
import { ManagerCommunicationWhatsappTemplatesPreviewDiagnostics } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPreviewDiagnostics';
import {
  buildDefaultSampleProfiles,
  createDefaultCustomProfile,
  DEFAULT_SAMPLE_PROFILES,
  KNOWN_VARIABLE_ALIASES,
  resolvePreviewLibraryName,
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
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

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
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('sample_a');
  const [highlightVariables, setHighlightVariables] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [showCustomInputs, setShowCustomInputs] = useState<boolean>(false);
  const liveLibraryName = useMemo(() => resolvePreviewLibraryName(), []);
  const sampleProfiles = useMemo(() => buildDefaultSampleProfiles(liveLibraryName), [liveLibraryName]);
  const [customProfile, setCustomProfile] = useState<StudentSampleProfile>(() => createDefaultCustomProfile(liveLibraryName));
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const activeProfile = useMemo(() => {
    if (selectedProfileId === 'custom') return customProfile;
    return sampleProfiles.find((p) => p.id === selectedProfileId) || sampleProfiles[0];
  }, [selectedProfileId, customProfile, sampleProfiles]);

  const diagnostics = useMemo(() => analyzeVariables(body), [body]);
  const renderedText = useMemo(() => renderTemplatePreviewText(body, activeProfile), [body, activeProfile]);

  const handleFixAliases = () => {
    if (!onUpdateBody || diagnostics.aliasTokens.length === 0) return;
    let nextBody = body;
    diagnostics.aliasTokens.forEach(({ token, suggested }) => {
      nextBody = nextBody.replaceAll(token, suggested);
    });
    onUpdateBody(nextBody);
    toast.success(tUi('toast_aliases_fixed', { count: diagnostics.aliasTokens.length }), {
      id: 'manager-wa-tpl-fix-aliases',
    });
  };

  const handleCopyPreview = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(renderedText);
        setCopied(true);
        toast.success(tUi('toast_preview_copied'), { id: 'manager-wa-tpl-copy-preview' });
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => {
          setCopied(false);
          copyTimerRef.current = null;
        }, 2500);
      } else {
        throw new Error('CLIPBOARD_UNAVAILABLE');
      }
    } catch {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-wa-tpl-copy-err' });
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
          const badgeColor = mapped ? mapped.badgeColor : 'bg-danger-bg text-danger-text border-danger';
          return (
            <span
              key={stableKey}
              className={`inline-block px-1.5 py-0.5 rounded font-semibold border ${badgeColor} mx-0.5`}
              title={tUi('preview_source_token_title', { token: part })}
            >
              {val}
            </span>
          );
        })}
      </p>
    );
  };

  return (
    <div data-testid="manager_whatsapp_templates-preview-panel" className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-text-secondary" id="manager-whatsapp-template-preview-label">
              {tUi('preview_heading')}
            </p>
            {diagnostics.isAllValid ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
                <CheckCircle2 size={11} aria-hidden="true" />
                <span>{tUi('preview_vars_ok')}</span>
              </span>
            ) : diagnostics.aliasTokens.length > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
                <AlertTriangle size={11} aria-hidden="true" />
                <span>{tUi('preview_vars_alias')}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
                <AlertCircle size={11} aria-hidden="true" />
                <span>{tUi('preview_vars_unknown')}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('preview_subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setHighlightVariables(!highlightVariables)}
            className={`inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer ${
              highlightVariables ? 'bg-primary text-on-primary border-primary' : 'bg-card hover:bg-surface-hover text-text-secondary border-border'
            }`}
            title={tUi('preview_highlight_title')}
          >
            <Eye size={13} aria-hidden="true" />
            <span>{highlightVariables ? tUi('preview_realistic_btn') : tUi('preview_highlight_btn')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyPreview()}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg text-xs font-medium bg-card hover:bg-surface-hover text-text-secondary border border-border motion-safe:transition-colors cursor-pointer"
            title={tUi('preview_copy_title')}
          >
            {copied ? <Check size={13} className="text-success-text" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? tUi('copied_btn') : tUi('copy_btn')}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5">
        <span className="text-xs font-medium text-text-secondary shrink-0 flex items-center gap-1">
          <User size={12} aria-hidden="true" />
          <span>{tUi('preview_persona_label')}</span>
        </span>
        {sampleProfiles.map((profile) => {
          const isSelected = selectedProfileId === profile.id;
          return (
            <button
              type="button"
              key={profile.id}
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedProfileId(profile.id);
                setShowCustomInputs(false);
              }}
              className={`shrink-0 inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer ${
                isSelected ? 'bg-success-bg text-success-text border-success' : 'bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover border-border'
              }`}
            >
              <span>{profile.name}</span>
              <span className="text-xs opacity-80">({profile.amount})</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={selectedProfileId === 'custom'}
          onClick={() => {
            setSelectedProfileId('custom');
            setShowCustomInputs(true);
          }}
          className={`shrink-0 inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer ${
            selectedProfileId === 'custom' ? 'bg-info-bg text-info-text border-info' : 'bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover border-border'
          }`}
        >
          <SlidersHorizontal size={12} aria-hidden="true" />
          <span>{tUi('preview_custom_persona_btn')}</span>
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

      <div className="rounded-2xl border border-border bg-surface overflow-hidden shadow-card">
        <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-success flex items-center justify-center text-on-success font-bold text-xs shrink-0">
              {tUi('preview_avatar_initials')}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-semibold text-text-primary truncate">{tUi('preview_business_name')}</span>
                <span className="w-4 h-4 rounded-full bg-success text-on-success flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">✓</span>
              </div>
              <p className="text-xs text-text-secondary truncate">
                {tUi('preview_account_meta', { name: activeProfile.name, seat: activeProfile.seat })}
              </p>
            </div>
          </div>
          <div className="text-right hidden sm:block shrink-0">
            <span className="text-xs text-success-text font-mono bg-success-bg px-2 py-0.5 rounded border border-success">
              {tUi('preview_stats', {
                chars: renderedText.length,
                words: renderedText.split(/\s+/).filter(Boolean).length,
              })}
            </span>
          </div>
        </div>

        <div className="p-3 sm:p-5 md:p-6 bg-surface min-h-[140px] sm:min-h-[160px] flex flex-col justify-end">
          <div className="max-w-[92%] sm:max-w-md ml-auto bg-success-bg border-success text-text-primary p-3 sm:p-4 rounded-2xl shadow-card space-y-1.5 border">
            {renderHighlightedContent()}
            <div className="flex items-center justify-end gap-1 text-xs text-text-secondary pt-0.5">
              <span>{tUi('preview_sample_label')}</span>
              <CheckCheck size={14} className="text-info-text" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
