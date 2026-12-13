'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedbackMsg(null);
    }, 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl text-foreground my-8 max-h-[90vh] flex flex-col">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground cursor-pointer">
          <X size={18} />
        </button>

        {/* Profile Card Header */}
        <div className="flex items-center gap-3.5 pb-4 border-b border-border shrink-0">
          <div className={`p-3 rounded-xl border ${user.isLocked ? 'border-destructive/40 bg-destructive/15 text-destructive' : 'border-primary/40 bg-primary/15 text-primary'}`}>
            {user.isLocked ? <Lock size={22} /> : <KeyRound size={22} />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-foreground">{user.name}</h2>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${user.isLocked ? 'bg-destructive/15 text-destructive border border-destructive/30' : 'bg-success/15 text-success border border-success/30'}`}>
                {user.isLocked ? 'ACCOUNT LOCKED' : 'ACTIVE'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{user.email} • {user.roleName} • Last Active: {user.lastActive}</p>
          </div>
        </div>

        {feedbackMsg && (
          <div role="status" className="my-3 p-2.5 rounded-xl border border-success/30 bg-success/10 text-xs text-success flex items-center gap-2">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border py-2.5 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('security_actions')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'security_actions' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Security Controls
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sessions')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'sessions' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Active Sessions ({user.activeSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('login_history')}
            className={`px-3 py-1.5 rounded-lg motion-safe:transition-all cursor-pointer whitespace-nowrap ${activeTab === 'login_history' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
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
                <p className="text-muted-foreground">Terminating a session revokes the JWT token immediately.</p>
                {user.activeSessions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onRevokeAllSessions(user.id);
                      showFeedback('All active sessions revoked.');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 font-bold cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Terminate All Sessions</span>
                  </button>
                )}
              </div>
              {user.activeSessions.map((session) => (
                <div key={session.sessionId} className="p-3 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground flex items-center gap-2 flex-wrap">
                      <Monitor size={14} className="text-primary" />
                      {session.device} • {session.ip}
                      {session.isCurrent && (
                        <span className="text-xs bg-success/15 text-success px-1.5 py-0.5 rounded border border-success/30">
                          Current Device
                        </span>
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5">{session.location} • Started {session.startedAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRevokeSession(user.id, session.sessionId);
                      showFeedback(`Session on ${session.device} terminated.`);
                    }}
                    className="p-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/15 cursor-pointer"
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
                <div key={item.id} className="p-2.5 rounded-xl border border-border bg-muted/30 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Globe size={14} className="text-muted-foreground" />
                    <div>
                      <span className="font-medium text-foreground">{item.ip}</span> ({item.browser})
                      <p className="text-muted-foreground">{item.device}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      item.status === 'SUCCESS'
                        ? 'bg-success/15 text-success'
                        : 'bg-destructive/15 text-destructive'
                    }`}>
                      {item.status}
                    </span>
                    <p className="text-muted-foreground mt-0.5">{item.timestamp}</p>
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
            className="px-4 py-1.5 rounded-xl border border-border bg-muted text-xs font-semibold text-foreground hover:bg-muted/80 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
