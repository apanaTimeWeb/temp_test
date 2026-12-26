'use client';

import { AlertTriangle, Check, CheckCircle2, FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ParsedEnquiryLead {
  name: string;
  phone: string;
  source: string;
  shift: string;
  preferredBranch?: string;
  notes?: string;
  isValid: boolean;
  validationError?: string;
}

interface AdminMembersEnquiriesImportPreviewProps {
  fileName: string | null;
  parsedRows: readonly ParsedEnquiryLead[];
  validCount: number;
  invalidCount: number;
  onReset: () => void;
}

const PREVIEW_ROW_CAP = 50;

export function AdminMembersEnquiriesImportPreview({
  fileName,
  parsedRows,
  validCount,
  invalidCount,
  onReset,
}: AdminMembersEnquiriesImportPreviewProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const visibleRows = parsedRows.slice(0, PREVIEW_ROW_CAP);
  const isTruncated = parsedRows.length > PREVIEW_ROW_CAP;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-highlight p-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-warning bg-warning-bg text-warning-text">
            <FileText size={18} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-text-primary truncate max-w-xs">{fileName || 'Leads File'}</p>
            <p className="text-xs text-text-secondary">{tOr('IMPORT_DETECTED', `Total detected: ${parsedRows.length} prospects`, { count: parsedRows.length })}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
            <CheckCircle2 size={13} aria-hidden="true" /> {tOr('IMPORT_VALID_LEADS', `${validCount} Valid Leads`, { count: validCount })}
          </span>
          {invalidCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-text">
              <AlertTriangle size={13} aria-hidden="true" /> {tOr('IMPORT_INVALID_ROWS', `${invalidCount} Invalid Rows`, { count: invalidCount })}
            </span>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs text-text-secondary hover:text-text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {tOr('IMPORT_CHANGE_FILE', 'Change File')}
          </button>
        </div>
      </div>

      {isTruncated && (
        <p role="status" className="rounded-lg border border-warning bg-warning-bg px-3.5 py-2 text-xs font-medium text-warning-text">
          {tOr('IMPORT_PREVIEW_CAPPED', `Showing first ${PREVIEW_ROW_CAP} of ${parsedRows.length} rows in preview. All ${validCount} valid rows will be imported.`, { shown: PREVIEW_ROW_CAP, total: parsedRows.length, valid: validCount })}
        </p>
      )}

      <div className="w-full rounded-xl border border-border bg-card max-h-72 overflow-auto">
        <table className="w-full text-start text-xs text-text-secondary">
          <thead className="sticky top-0 bg-surface-highlight border-b border-border font-semibold text-text-secondary z-10 whitespace-nowrap">
            <tr>
              <th className="px-3.5 py-2.5">{t('STATUS')}</th>
              <th className="px-3.5 py-2.5">{t('NAME')}</th>
              <th className="px-3.5 py-2.5">{t('PHONE')}</th>
              <th className="px-3.5 py-2.5">{t('SOURCE')}</th>
              <th className="px-3.5 py-2.5">{t('PREFERRED_SHIFT')}</th>
              <th className="px-3.5 py-2.5">{tOr('DETAIL_BRANCH', 'Branch')}</th>
              <th className="px-3.5 py-2.5">{t('NOTES')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleRows.map((row, idx) => (
              <tr key={`enq-import-row-${idx}`} className={`hover:bg-surface-hover ${!row.isValid ? 'bg-danger-bg' : ''}`}>
                <td className="px-3.5 py-2">
                  {row.isValid ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text">
                      <Check size={13} aria-hidden="true" /> {tOr('IMPORT_READY', 'Ready')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger-text" title={row.validationError}>
                      <AlertTriangle size={13} aria-hidden="true" /> {row.validationError}
                    </span>
                  )}
                </td>
                <td className="px-3.5 py-2 font-medium text-text-primary">{row.name || '—'}</td>
                <td className="px-3.5 py-2 font-mono text-text-secondary">{row.phone || '—'}</td>
                <td className="px-3.5 py-2">
                  <span className="inline-flex items-center rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text">
                    {row.source}
                  </span>
                </td>
                <td className="px-3.5 py-2 text-primary-text">{row.shift}</td>
                <td className="px-3.5 py-2 text-text-secondary">{row.preferredBranch}</td>
                <td className="px-3.5 py-2 text-text-secondary truncate max-w-xs">{row.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
