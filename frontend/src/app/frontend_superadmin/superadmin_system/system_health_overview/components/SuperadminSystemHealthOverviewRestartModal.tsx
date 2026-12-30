'use client';
import { useState } from 'react';
import { X, AlertTriangle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface RestartModalProps {
  service: ServiceNode | null;
  onClose: () => void;
  onRestartComplete: (serviceId: string) => Promise<void> | void;
}

export default function SuperadminSystemHealthOverviewRestartModal({
  service,
  onClose,
  onRestartComplete,
}: RestartModalProps) {
  const [restarting, setRestarting] = useState(false);

  if (!service) return null;

  const handleConfirmRestart = async () => {
    setRestarting(true);
    try {
      await onRestartComplete(service.id);
      toast.success(`Service ${service.name} restarted successfully`, {
        id: `superadmin:system_health:restart:${service.id}`,
      });
      onClose();
    } catch {
      toast.error(`Failed to restart ${service.name}. Please retry.`, { id: `superadmin:system_health:restart-err:${service.id}` });
    } finally {
      setRestarting(false);
    }
  };

  return (
    <ModalPortal><div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-base">
      <div className="relative w-full max-w-md rounded-2xl border border-warning bg-card p-6 shadow-sm text-text-primary flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning-bg border border-warning text-warning-text">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-text-primary">Restart Microservice</h2>
              <p className="text-xs text-text-secondary">Initiate graceful rolling restart</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={restarting}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-3 text-xs text-text-secondary">
          <p>
            Are you sure you want to gracefully restart <strong className="text-text-primary">{service.name}</strong> on instance <span className="font-mono text-success-text">{service.node}</span>?
          </p>
          <div className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text space-y-1">
            <p className="font-semibold text-warning-text">Rolling Reload Policy:</p>
            <p className="text-xs">
              Active requests will drain naturally over 5 seconds while traffic routes to warm peer replicas.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={restarting}
            className="px-3.5 py-1.5 rounded-xl border border-border hover:bg-surface-hover text-text-secondary text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmRestart}
            disabled={restarting}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-warning-bg border border-warning hover:bg-surface-hover text-warning-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-md disabled:opacity-50"
          >
            {restarting && <RefreshCw size={13} className="motion-safe:animate-spin" />}
            <span>{restarting ? 'Restarting Cluster...' : 'Confirm Restart'}</span>
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
