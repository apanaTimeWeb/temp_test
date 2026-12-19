'use client';

import {
AlertTriangle,
CheckCircle2,
Clock,
Globe,
Laptop,
Loader2,
LogOut,
MapPin,
Monitor,
Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { ManagerActiveSession } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

interface ManagerSettingsSecurityActiveSessionsPanelProps {
  sessions: ManagerActiveSession[];
  onRevokeSession: (sessionId: string) => Promise<boolean> | void;
  onLogoutAllOtherSessions: () => Promise<boolean> | void;
}

export function ManagerSettingsSecurityActiveSessionsPanel({
  sessions,
  onRevokeSession,
  onLogoutAllOtherSessions,
}: ManagerSettingsSecurityActiveSessionsPanelProps) {
  const [showLogoutAllModal, setShowLogoutAllModal] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);

  const getDeviceIcon = (session: ManagerActiveSession) => {
    if (session.deviceType === 'mobile') {
      return <Smartphone size={18} className="text-warning" />;
    }
    if (session.device.toLowerCase().includes('macbook') || session.device.toLowerCase().includes('laptop')) {
      return <Laptop size={18} className="text-text-primary" />;
    }
    return <Monitor size={18} className="text-info" />;
  };

  const handleRevoke = async (id: string, deviceName: string) => {
    setRevokingId(id);
    try {
      const ok = await onRevokeSession(id);
      if (ok !== false) {
        toast.success(`Session ended for ${deviceName}`, { id: `revoke-session-${id}` });
      }
    } finally {
      setRevokingId(null);
    }
  };

  const handleConfirmLogoutAll = async () => {
    setIsRevokingAll(true);
    try {
      const ok = await onLogoutAllOtherSessions();
      if (ok !== false) {
        setShowLogoutAllModal(false);
        toast.success('All other devices have been logged out.', { id: 'logout-all-sessions' });
      }
    } finally {
      setIsRevokingAll(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <Monitor size={18} className="text-warning" />
            <span>Active Signed-In Devices ({sessions.length})</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Devices currently authorized to access your manager account.
          </p>
        </div>

        {otherSessionsCount > 0 && (
          <button
            type="button"
            onClick={() => setShowLogoutAllModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger motion-safe:transition-all cursor-pointer self-start sm:self-auto shrink-0"
          >
            <LogOut size={13} />
            <span>Log Out All Other Devices ({otherSessionsCount})</span>
          </button>
        )}
      </div>

      {/* Responsive Session Cards */}
      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-secondary">
          No active signed-in device sessions found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {sessions.map((session) => (
          <div
            key={session.id}
            className={`rounded-xl border p-3.5 sm:p-4 motion-safe:transition-all ${
              session.isCurrent
                ? 'border-success bg-success-bg shadow-sm'
                : 'mgr-sec-session-card'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Left Details */}
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    session.isCurrent
                      ? 'bg-success-bg border border-success'
                      : 'bg-surface-highlight border border-border'
                  }`}
                >
                  {getDeviceIcon(session)}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-text-primary">
                      {session.device}
                    </span>
                    {session.isCurrent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-success px-2 py-0.2 text-xs font-bold text-success">
                        <CheckCircle2 size={10} />
                        Current Device
                      </span>
                    ) : (
                      <span className="rounded-full bg-surface-highlight px-2 py-0.2 text-xs text-text-secondary">
                        Remote Session
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-text-secondary">
                    <span className="text-text-primary">{session.browser} • {session.os}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs">
                      <Globe size={11} className="text-text-secondary" />
                      {session.ip}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={11} className="text-text-secondary" />
                      {session.location}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-warning font-medium">
                      <Clock size={11} />
                      {session.lastActive}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Action */}
              <div className="self-end sm:self-center shrink-0">
                {session.isCurrent ? (
                  <span className="text-xs font-semibold text-success px-2.5 py-1 rounded-md bg-success-bg border border-success">
                    Online Now
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRevoke(session.id, session.device)}
                    disabled={revokingId === session.id}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger motion-safe:transition-all cursor-pointer disabled:opacity-50"
                  >
                    {revokingId === session.id ? <Loader2 size={12} className="motion-safe:animate-spin" aria-hidden="true" /> : <LogOut size={12} />}
                    <span>{revokingId === session.id ? 'Revoking...' : 'Revoke Session'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
          ))}
        </div>
      )}

      {/* Log Out All Modal */}
      {showLogoutAllModal && (
        <div role="dialog" aria-modal="true" aria-label="Log out all other devices" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4">
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-danger">
              <AlertTriangle size={20} />
              <h4 className="text-sm font-bold text-text-primary">Log out all other devices?</h4>
            </div>
            <p className="text-xs text-text-secondary">
              This will immediately sign out all other devices except this current session. Continue?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutAllModal(false)}
                className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRevokingAll}
                onClick={() => void handleConfirmLogoutAll()}
                className="min-h-11 px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 disabled:opacity-50 text-xs font-bold text-on-danger"
              >
                {isRevokingAll ? 'Terminating...' : 'Yes, Terminate Other Sessions'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
