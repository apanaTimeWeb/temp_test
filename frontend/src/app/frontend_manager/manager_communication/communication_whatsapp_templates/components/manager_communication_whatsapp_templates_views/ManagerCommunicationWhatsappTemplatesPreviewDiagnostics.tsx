'use client';

import type { VariableDiagnostics } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesPreviewHelpers';
import { AlertCircle, AlertTriangle, CheckCheck } from 'lucide-react';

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
  return (
    <>
      {diagnostics.aliasTokens.length > 0 && (
        <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 text-warning text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2">
            <AlertTriangle size={15} className="text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-warning">Non-standard variable token detected</p>
              <p className="text-micro text-warning/90 mt-0.5">
                {diagnostics.aliasTokens.map((a) => `"${a.token}" → "${a.suggested}"`).join(', ')}. Messages may fail on standard dispatch if not normalized.
              </p>
            </div>
          </div>
          {showFixButton && onFixAliases && (
            <button
              type="button"
              onClick={onFixAliases}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning/20 hover:bg-warning/30 text-warning border border-warning/40 text-xs font-semibold cursor-pointer shrink-0 motion-safe:transition-colors"
            >
              <CheckCheck size={13} />
              <span>Auto-Fix All Aliases</span>
            </button>
          )}
        </div>
      )}

      {diagnostics.unknownTokens.length > 0 && (
        <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-start gap-2">
          <AlertCircle size={15} className="text-danger shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-danger">
              Unrecognized variables detected: {diagnostics.unknownTokens.join(', ')}
            </p>
            <p className="text-micro text-danger/90 mt-0.5">
              These will appear literally in brackets to the student. Please replace them with valid tokens from the chips above (e.g. &#123;name&#125;, &#123;amount&#125;).
            </p>
          </div>
        </div>
      )}
    </>
  );
}
