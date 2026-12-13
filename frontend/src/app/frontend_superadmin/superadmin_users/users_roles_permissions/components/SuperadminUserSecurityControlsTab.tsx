'use client';

import React, { useState } from 'react';
import { Lock, Unlock, Clock } from 'lucide-react';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminUserSecurityControlsTabProps {
  user: UserSecurityAccount;
  onToggleLock: (userId: string, reason?: string) => void;
  onTriggerPasswordReset: (userId: string) => string;
  onResetMfa: (userId: string) => void;
  onGrantTemporaryPermission: (userId: string, days: number, note: string) => void;
  showFeedback: (msg: string) => void;
}

export default function SuperadminUserSecurityControlsTab({
  user,
  onToggleLock,
  onTriggerPasswordReset,
  onResetMfa,
  onGrantTemporaryPermission,
  showFeedback,
}: SuperadminUserSecurityControlsTabProps) {
  const [showLockPrompt, setShowLockPrompt] = useState(false);
  const [lockReason, setLockReason] = useState('Security audit alert');
  const [showMfaConfirm, setShowMfaConfirm] = useState(false);
  const [tempDays, setTempDays] = useState(7);
  const [tempNote, setTempNote] = useState('');

  const handlePasswordReset = () => {
    const msg = onTriggerPasswordReset(user.id);
    showFeedback(msg);
  };

  const handleGrantTemp = (e: React.FormEvent) => {
    e.preventDefault();
    onGrantTemporaryPermission(user.id, tempDays, tempNote.trim() || 'Temporary operational duty');
    showFeedback(`Temporary elevated permissions granted for ${tempDays} days.`);
  };

  return (
    <div className="space-y-3.5">
      {/* Account Lock Toggle */}
      <div className="p-3.5 rounded-xl border border-border bg-muted/40 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <p className="font-bold text-foreground flex items-center gap-1.5">
              {user.isLocked ? <Lock size={14} className="text-destructive" /> : <Unlock size={14} className="text-success" />}
              Account Access Lock
            </p>
            <p className="text-muted-foreground mt-0.5">Immediately blocks login and terminates active sessions.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (user.isLocked) {
                onToggleLock(user.id, '');
                showFeedback('Account unlocked successfully.');
              } else {
                onToggleLock(user.id, lockReason || 'Security audit alert');
                showFeedback('Account locked and all sessions terminated.');
              }
            }}
            className={`px-3.5 py-1.5 rounded-lg font-bold motion-safe:transition-all cursor-pointer shrink-0 ${
              user.isLocked ? 'bg-success hover:bg-success/90 text-success-foreground' : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
            }`}
          >
            {user.isLocked ? 'Unlock Account' : 'Lock Account'}
          </button>
        </div>
      </div>

      {/* Password Reset */}
      <div className="p-3.5 rounded-xl border border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <p className="font-bold text-foreground">Trigger Secure Password Reset</p>
          <p className="text-muted-foreground mt-0.5">Dispatches a one-time invitation link to user email.</p>
        </div>
        <button
          type="button"
          onClick={handlePasswordReset}
          className="px-3.5 py-1.5 rounded-lg border border-primary/30 bg-primary/15 text-primary hover:bg-primary/25 font-bold cursor-pointer shrink-0"
        >
          Send Reset Link
        </button>
      </div>

      {/* MFA Reset */}
      <div className="p-3.5 rounded-xl border border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <p className="font-bold text-foreground">MFA Security Reset</p>
          <p className="text-muted-foreground mt-0.5">Status: {user.mfaEnabled ? 'MFA Configured & Active' : 'MFA Not Enrolled'}</p>
        </div>
        {showMfaConfirm ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-warning font-semibold">Confirm MFA Reset?</span>
            <button
              type="button"
              onClick={() => setShowMfaConfirm(false)}
              className="px-2 py-1 text-xs rounded border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetMfa(user.id);
                setShowMfaConfirm(false);
                showFeedback('MFA reset. User must re-enroll MFA on next login.');
              }}
              className="px-2.5 py-1 text-xs rounded bg-warning text-warning-foreground font-bold cursor-pointer"
            >
              Yes, Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowMfaConfirm(true)}
            disabled={!user.mfaEnabled}
            className="px-3.5 py-1.5 rounded-lg border border-warning/30 bg-warning/15 text-warning hover:bg-warning/25 font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            Reset MFA Token
          </button>
        )}
      </div>

      {/* Temporary Permissions Expiry */}
      <form onSubmit={handleGrantTemp} className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 space-y-2.5">
        <p className="font-bold text-primary">Grant Temporary Permissions with Auto-Expiry</p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="sm:w-1/3">
            <label className="text-xs text-muted-foreground">Duration</label>
            <select
              value={tempDays}
              onChange={(e) => setTempDays(Number(e.target.value))}
              className="w-full mt-1 rounded-lg border border-border bg-input p-1.5 text-xs text-foreground"
            >
              <option value={1}>24 Hours</option>
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="text-xs text-muted-foreground">Audit Justification / Note</label>
            <input maxLength={250}
              type="text"
              placeholder="e.g. Interim duty cover during vacation"
              value={tempNote}
              onChange={(e) => setTempNote(e.target.value)}
              className="w-full mt-1 rounded-lg border border-border bg-input p-1.5 text-xs text-foreground"
            />
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer text-xs"
          >
            <Clock size={12} />
            <span>Apply Temporary Permission</span>
          </button>
        </div>
      </form>
    </div>
  );
}
