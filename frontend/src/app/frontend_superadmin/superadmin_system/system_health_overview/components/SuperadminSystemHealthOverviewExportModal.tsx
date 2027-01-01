'use client';
import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { X, Download, FileText, FileSpreadsheet, Printer, Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import {
  buildSystemHealthSnapshotPayload,
  exportSystemHealthCSV,
  exportSystemHealthJSON,
  printSystemHealthReport,
  type SystemHealthTelemetryData,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/utils/SuperadminSystemHealthOverviewExportUtils';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetryData?: SystemHealthTelemetryData;
  services?: ServiceNode[];
  snapshotTime?: Date;
}

const EMPTY_TELEMETRY: SystemHealthTelemetryData = {
  rps: '—',
  latency: '—',
  errorRate: '—',
  webSockets: '—',
  uptime: '—',
};

export default function SuperadminSystemHealthOverviewExportModal({
  isOpen,
  onClose,
  telemetryData = EMPTY_TELEMETRY,
  services = [],
  snapshotTime,
}: ExportModalProps) {
  const [copied, setCopied] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCopied(false);
      return;
    }
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      openerRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExportJSON = () => {
    exportSystemHealthJSON(telemetryData, services);
    onClose();
  };

  const handleExportCSV = () => {
    exportSystemHealthCSV(services);
    onClose();
  };

  const handleCopyJSON = () => {
    const payload = buildSystemHealthSnapshotPayload(telemetryData, services);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(JSON.stringify(payload, null, 2))
        .then(() => {
          setCopied(true);
          toast.success('Snapshot JSON copied to clipboard', {
            id: 'superadmin:system_health:copy-json',
          });
        })
        .catch(() => {
          toast.error('Unable to copy JSON to clipboard', {
            id: 'superadmin:system_health:copy-json-error',
          });
        });
    }
  };

  const handlePrint = () => {
    onClose();
    printSystemHealthReport(telemetryData, services);
  };

  return (
    <ModalPortal><div role="dialog" aria-modal="true" aria-labelledby="sa-health-export-title" className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-200">
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-sm text-text-primary flex flex-col focus:outline-none">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success-bg border border-success text-success-text">
              <Download size={20} />
            </div>
            <div>
              <h2 id="sa-health-export-title" className="text-base font-bold text-text-primary">Export System Health Snapshot</h2>
              <p className="text-xs text-text-secondary">Download telemetry metrics, cluster status, and audit reports</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Export Options Grid */}
        <div className="py-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex flex-col items-center justify-center p-4 rounded-xl border border-success bg-success-bg hover:bg-surface-hover motion-safe:transition-all text-center group cursor-pointer"
          >
            <div className="p-3 rounded-xl bg-card text-success-text mb-2 group-hover:scale-110 motion-safe:transition-transform">
              <FileText size={22} />
            </div>
            <span className="text-xs font-bold text-text-primary">JSON Telemetry</span>
            <span className="text-xs text-text-secondary mt-0.5">Machine readable</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex flex-col items-center justify-center p-4 rounded-xl border border-info bg-info-bg hover:bg-surface-hover motion-safe:transition-all text-center group cursor-pointer"
          >
            <div className="p-3 rounded-xl bg-card text-info-text mb-2 group-hover:scale-110 motion-safe:transition-transform">
              <FileSpreadsheet size={22} />
            </div>
            <span className="text-xs font-bold text-text-primary">CSV Matrix</span>
            <span className="text-xs text-text-secondary mt-0.5">Spreadsheet table</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex flex-col items-center justify-center p-4 rounded-xl border border-primary bg-primary-subtle hover:bg-surface-hover motion-safe:transition-all text-center group cursor-pointer"
          >
            <div className="p-3 rounded-xl bg-card text-primary-text mb-2 group-hover:scale-110 motion-safe:transition-transform">
              <Printer size={22} />
            </div>
            <span className="text-xs font-bold text-text-primary">Print / PDF</span>
            <span className="text-xs text-text-secondary mt-0.5">Executive audit</span>
          </button>
        </div>

        {/* Snapshot Summary Box */}
        <div className="p-3.5 rounded-xl border border-border bg-surface text-xs space-y-1.5 mb-4">
          <div className="flex justify-between text-text-secondary">
            <span>Snapshot Time:</span>
            <span className="font-mono text-text-primary">{format(snapshotTime ?? new Date(), 'dd MMM yyyy, HH:mm:ss')}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Included Services:</span>
            <span className="text-success-text font-semibold">{services.length} Active Nodes</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Global Availability:</span>
            <span className="text-success-text font-semibold">{telemetryData.uptime}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleCopyJSON}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            {copied ? <Check size={13} className="text-success-text" /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy JSON'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
