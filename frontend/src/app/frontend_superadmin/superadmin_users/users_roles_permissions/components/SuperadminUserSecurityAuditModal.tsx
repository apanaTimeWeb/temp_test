'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  X, ShieldAlert, KeyRound, Lock, CheckCircle2,
  Trash2, Globe, Monitor
} from 'lucide-react';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import SuperadminUserSecurityControlsTab from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUserSecurityControlsTab';

interface SuperadminUserSecurityAuditModalProps {
  user: UserSecurityAccount;
  onClose: () => void;
  onToggleLock: (userId: string, reason?: string) => void;
  onTriggerPasswordReset: (userId: string) => string;
  onResetMfa: (userId: string) => void;
  onRevokeSession: (userId: string, sessionId: string) => void;
  onRevokeAllSessions: (userId: string) => void;
  onGrantTemporaryPermission: (userId: string, days: number, note: string) => void;
}

export default function SuperadminUserSecurityAuditModal({
  user,
  onClose,
  onToggleLock,
  onTriggerPasswordReset,
  onResetMfa,
  onRevokeSession,
  onRevokeAllSessions,
  onGrantTemporaryPermission,
}: SuperadminUserSecurityAuditModalProps) {
  const [activeTab, setActiveTab] = useState<'security_actions' | 'sessions' | 'login_history'>('security_actions');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    toast.success(msg, { id: 'superadmin:users_roles:audit-feedback' });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog text-text-primary my-8 max-h-[90vh] flex flex-col">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-text-secondary hover:text-text-primary cursor-pointer">
          <X size={18} />
        </button>

        {/* Profile Card Header */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-border shrink-0">
          <div className={`p-3 rounded-xl border ${user.isLocked ? 'border-danger-border bg-danger-bg text-danger-text' : 'border-border bg-primary-subtle text-primary-text'}`}>
            {user.isLocked ? <Lock size={22} /> : <KeyRound size={22} />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-text-primary">{user.name}</h2>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${user.isLocked ? 'bg-danger-bg text-danger-text border border-danger-border' : 'bg-success-bg text-success-text border border-success-border'}`}>
                {user.isLocked ? 'ACCOUNT LOCKED' : 'ACTIVE'}
              </span>
            </div>
            <p className="text-xs text-text-secondary">{user.email} • {user.roleName} • Last Active: {user.lastActive}</p>
          </div>
        </div>

        {feedbackMsg && (
          <div role="status" className="my-3 p-2.5 rounded-xl border border-success-border bg-success-bg text-xs text-success-text flex items-center gap-2">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border py-2.5 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('security_actions')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'security_actions' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            Security Controls
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'sessions' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            Active Sessions ({user.activeSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('login_history')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'login_history' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            Login History ({user.loginHistory.length})
          </button>
        </div>

        {/* Content Area */}
        <div className="overflow-y-auto my-3 flex-1 text-xs space-y-4 pr-1">
          {activeTab === 'security_actions' && (
            <SuperadminUserSecurityControlsTab
              user={user}
              onToggleLock={onToggleLock}
              onTriggerPasswordReset={onTriggerPasswordReset}
              onResetMfa={onResetMfa}
              onGrantTemporaryPermission={onGrantTemporaryPermission}
              showFeedback={showFeedback}
            />
          )}

          {activeTab === 'sessions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-text-secondary">Terminating a session revokes the JWT token immediately.</p>
                {user.activeSessions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onRevokeAllSessions(user.id);
                      showFeedback('All active sessions revoked.');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-danger-text hover:opacity-80 font-bold cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Terminate All Sessions</span>
                  </button>
                )}
              </div>
              {user.activeSessions.map((session) => (
                <div key={session.sessionId} className="p-3 rounded-xl border border-border bg-surface flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-text-primary flex items-center gap-2 flex-wrap">
                      <Monitor size={14} className="text-primary-text" />
                      {session.device} • {session.ip}
                      {session.isCurrent && (
                        <span className="text-xs bg-success-bg text-success-text px-1.5 py-0.5 rounded border border-success-border">
                          Current Device
                        </span>
                      )}
                    </p>
                    <p className="text-text-secondary text-xs mt-0.5">{session.location} • Started {session.startedAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRevokeSession(user.id, session.sessionId);
                      showFeedback(`Session on ${session.device} terminated.`);
                    }}
                    className="p-1.5 rounded-lg border border-danger-border text-danger-text hover:bg-danger-bg cursor-pointer"
                    title="Terminate Session"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'login_history' && (
            <div className="space-y-2">
              {user.loginHistory.map((item) => (
                <div key={item.id} className="p-2.5 rounded-xl border border-border bg-surface flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Globe size={14} className="text-text-secondary" />
                    <div>
                      <span className="font-medium text-text-primary">{item.ip}</span> ({item.browser})
                      <p className="text-text-secondary">{item.device}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      item.status === 'SUCCESS'
                        ? 'bg-success-bg text-success-text'
                        : 'bg-danger-bg text-danger-text'
                    }`}>
                      {item.status}
                    </span>
                    <p className="text-text-secondary mt-0.5">{item.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-border flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
