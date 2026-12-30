'use client';
/**
 * Responsibility: Modal dialog allowing export of current settings snapshot as JSON manifest or clipboard copy.
 * Flow: User clicks Export -> Modal opens -> Download or Copy JSON -> Close.
 */
import { useEffect, useRef, useState } from 'react';
import { Download, Copy, Check, X, FileJson } from 'lucide-react';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminSettingsGeneralExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentValues: SuperadminSettingsFormValues;
}

export function SuperadminSettingsGeneralExportModal({
  isOpen,
  onClose,
  currentValues,
}: SuperadminSettingsGeneralExportModalProps) {
  const [copied, setCopied] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const sanitizedSnapshot = {
    ...currentValues,
    maintenance: currentValues.maintenance
      ? { ...currentValues.maintenance, emergencyBypassKey: currentValues.maintenance.emergencyBypassKey ? '[REDACTED]' : '' }
      : currentValues.maintenance,
  };
  const jsonString = JSON.stringify(sanitizedSnapshot, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `libraryos-global-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 motion-safe:animate-fade-in"
    >
      <div
        ref={modalRef}
        className="rounded-2xl border border-border bg-overlay max-w-xl w-full p-6 shadow-dialog flex flex-col gap-4 text-text-primary max-h-[85vh]"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary-subtle border border-border text-primary-text">
              <FileJson size={22} aria-hidden="true" />
            </div>
            <div>
              <h2 id="export-modal-title" className="text-base font-bold text-text-primary">
                Export System Configuration
              </h2>
              <span className="text-xs text-text-secondary">
                JSON manifest snapshot of all platform setting domains.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-all cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="relative rounded-xl border border-border bg-surface p-3.5 overflow-hidden">
          <pre className="text-xs font-mono text-info-text max-h-64 overflow-y-auto overflow-x-auto">
            {jsonString}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-11 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle hover:bg-primary hover:text-on-primary text-xs font-semibold text-primary-text inline-flex items-center gap-2 motion-safe:transition-all cursor-pointer"
            data-testid="settings-export-copy-btn"
          >
            {copied ? <Check size={14} className="text-success-text" /> : <Copy size={14} />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy JSON'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-11 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold inline-flex items-center gap-2 motion-safe:transition-all shadow-sm cursor-pointer"
            data-testid="settings-export-download-btn"
          >
            <Download size={14} />
            <span>Download Configuration JSON</span>
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
