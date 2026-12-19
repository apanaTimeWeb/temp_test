'use client';
// RESPONSIBILITY: Localized variable diagnostics alerts (alias auto-fix + unknown variable warning).

import type { VariableDiagnostics } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { AlertCircle, AlertTriangle, CheckCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationWhatsappTemplatesPreviewDiagnosticsProps {
  diagnostics: VariableDiagnostics;
  onFixAliases?: () => void;
  showFixButton: boolean;
}

export function ManagerCommunicationWhatsappTemplatesPreviewDiagnostics({
  diagnostics,
  onFixAliases,
  showFixButton,
}: ManagerCommunicationWhatsappTemplatesPreviewDiagnosticsProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');

  return (
    <>
      {diagnostics.aliasTokens.length > 0 && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">{tUi('diag_alias_heading')}</p>
              <p className="text-xs mt-0.5">
                {tUi('diag_alias_desc', {
                  pairs: diagnostics.aliasTokens.map((a) => `"${a.token}" → "${a.suggested}"`).join(', '),
                })}
              </p>
            </div>
          </div>
          {showFixButton && onFixAliases && (
            <button
              type="button"
              onClick={onFixAliases}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 rounded-lg bg-card text-warning-text border border-warning text-xs font-semibold cursor-pointer shrink-0 motion-safe:transition-colors hover:bg-surface-hover"
            >
              <CheckCheck size={13} aria-hidden="true" />
              <span>{tUi('diag_fix_aliases_btn')}</span>
            </button>
          )}
        </div>
      )}

      {diagnostics.unknownTokens.length > 0 && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-danger-bg border border-danger text-danger-text text-xs flex items-start gap-2"
        >
          <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {tUi('diag_unknown_heading', { tokens: diagnostics.unknownTokens.join(', ') })}
            </p>
            <p className="text-xs mt-0.5">{tUi('diag_unknown_desc')}</p>
          </div>
        </div>
      )}
    </>
  );
}
