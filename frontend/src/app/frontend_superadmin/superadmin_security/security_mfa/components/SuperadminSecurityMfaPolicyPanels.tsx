'use client';
/** Responsibility: Superadmin Security Policy Panels; full interactive management of Multi-Factor Authentication (MFA), SuperAdmin enforcement, and recovery codes. */
import { useState } from 'react';
import {
  ShieldCheck, Smartphone, Mail, MessageSquare, Key, RefreshCw, Lock,
} from 'lucide-react';
import type { SuperadminSecurityPolicyPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';
import SuperadminSecurityMfaRecoveryModal from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaRecoveryModal';
import SuperadminSecurityMfaAccountsTable from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaAccountsTable';

export default function SuperadminSecurityMfaPolicyPanels({
  activeTab,
  twoFA,
  saving = false,
  regeneratingCodes = false,
  onToggleMfa,
  onSelectMethod,
  onToggleEnforceSuperadmin,
  onToggleRequireAdmins,
  onToggleStepUp,
  onGenerateRecoveryCodes,
  enrollmentAccounts,
  enrollmentTotal,
  enrollmentPage,
  enrollmentPageSize,
  enrollmentSearch,
  enrollmentRole,
  testingAccountId,
  onEnrollmentSearchChange,
  onEnrollmentRoleChange,
  onEnrollmentPageChange,
  onEnrollmentPageSizeChange,
  onTestAuth,
  handleSave,
}: SuperadminSecurityPolicyPanelsProps) {
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);

  const methods = [
    {
      value: 'Authenticator App (Google/Authy)',
      title: 'Authenticator App (TOTP)',
      desc: 'Google Authenticator, Authy, 1Password. 6-digit rolling code (Recommended)',
      icon: Smartphone,
      iconColor: 'text-primary-text',
      badge: 'Most Secure',
      badgeColor: 'border-success bg-success-bg text-success-text',
    },
    {
      value: 'Hardware Security Key (FIDO2/WebAuthn)',
      title: 'FIDO2 / WebAuthn Hardware Key',
      desc: 'YubiKey, Apple Touch ID, Windows Hello physical hardware token',
      icon: Key,
      iconColor: 'text-info-text',
      badge: 'Phishing-Proof',
      badgeColor: 'border-border bg-info-bg text-info-text',
    },
    {
      value: 'Email OTP',
      title: 'Email One-Time Password',
      desc: '6-digit verification code sent to verified registered primary email address',
      icon: Mail,
      iconColor: 'text-info-text',
      badge: 'Fallback',
      badgeColor: 'border-border bg-info-bg text-info-text',
    },
    {
      value: 'SMS OTP',
      title: 'SMS One-Time Password',
      desc: 'SMS text message sent via telephony provider (+91 / +1 / International)',
      icon: MessageSquare,
      iconColor: 'text-warning-text',
      badge: 'Convenient',
      badgeColor: 'border-warning bg-warning-bg text-warning-text',
    },
  ] as const;

  if (activeTab !== '2FA & MFA') return null;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl space-y-6 motion-safe:animate-fade-in motion-reduce:animate-none">
      {/* 1. Mandatory SuperAdmin MFA Enforcement Hero */}
      <div className="rounded-2xl border border-success bg-surface p-4 sm:p-5 shadow-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-success bg-success-bg text-success-text">
              <ShieldCheck size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-text-primary">SuperAdmin Mandatory MFA Enforcement</h2>
                <span className="rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-semibold text-success-text">
                  Zero Trust Mandate
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 leading-relaxed max-w-xl">
                Mandates multi-factor authentication on every login for all SuperAdmin accounts. Unenrolled accounts are forced to complete TOTP setup before console access.
              </p>
            </div>
          </div>

          <label className="sa-toggle shrink-0 cursor-pointer">
            <input
              id="security-mfa-global-toggle"
              type="checkbox"
              aria-label="SuperAdmin Mandatory MFA Enforcement"
              checked={twoFA.enabled}
              disabled={saving}
              onChange={(e) => onToggleMfa(e.target.checked)}
              data-testid="superadmin-mfa-global-toggle"
            />
            <span className="sa-slider"></span>
          </label>
        </div>

        {/* Enforcement Toggles */}
        {twoFA.enabled && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3.5 mt-3.5 border-t border-success text-xs">
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-success bg-card">
              <div className="min-w-0">
                <p className="font-bold text-text-primary">Enforce SuperAdmin Only</p>
                <p className="text-xs text-text-secondary">Mandatory for CSO &amp; Root</p>
              </div>
              <input
                type="checkbox"
                aria-label="Enforce SuperAdmin Only"
                checked={twoFA.enforceSuperadminsOnly}
                disabled={saving}
                onChange={(e) => onToggleEnforceSuperadmin(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded accent-success cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-success bg-card">
              <div className="min-w-0">
                <p className="font-bold text-text-primary">Require Library Admins</p>
                <p className="text-xs text-text-secondary">7-day onboarding grace</p>
              </div>
              <input
                type="checkbox"
                aria-label="Require Library Admins"
                checked={twoFA.requireForAdmins}
                disabled={saving}
                onChange={(e) => onToggleRequireAdmins(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded accent-success cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-success bg-card">
              <div className="min-w-0">
                <p className="font-bold text-text-primary">Step-Up Authentication</p>
                <p className="text-xs text-text-secondary">Prompts on critical actions</p>
              </div>
              <input
                type="checkbox"
                aria-label="Step-Up Authentication"
                checked={twoFA.stepUpAuth}
                disabled={saving}
                onChange={(e) => onToggleStepUp(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded accent-success cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Primary Authenticator Method Selection */}
      {twoFA.enabled && (
        <div className="p-4 sm:p-5 border border-border bg-surface rounded-2xl shadow-card space-y-3">
          <div className="border-b border-border pb-2.5">
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Smartphone size={16} className="text-primary-text" />
              <span>Primary Approved Authenticator Methods</span>
            </h3>
            <p className="text-xs text-text-secondary">
              Select the primary authentication factor recommended and enforced for SuperAdmins across the platform.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {methods.map(({ value, title, desc, icon: Icon, iconColor, badge, badgeColor }) => {
              const isSelected = twoFA.method === value;
              return (
                <label
                  key={value}
                  className={`flex flex-col justify-between p-3.5 rounded-xl border motion-safe:transition-all cursor-pointer ${
                    isSelected
                      ? 'border-border-focus bg-primary-subtle shadow-card'
                      : 'border-border bg-card hover:border-border-focus'
                  }`}
                  data-testid={`superadmin-mfa-method-${value}`}
                >
                  <div className="flex items-start justify-between gap-2.5 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`p-1.5 rounded-lg bg-surface border border-border shrink-0 ${iconColor}`}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary">{title}</p>
                        <span className={`inline-block text-xs px-1.5 py-0.5 rounded-full border font-semibold ${badgeColor}`}>
                          {badge}
                        </span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="mfa-primary-method"
                      value={value}
                      checked={isSelected}
                      disabled={saving}
                      onChange={() => onSelectMethod(value)}
                      className="accent-primary mt-1 shrink-0"
                    />
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">{desc}</p>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Emergency Backup Recovery Codes */}
      <div className="p-4 sm:p-5 border border-warning bg-surface rounded-2xl shadow-card">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-warning bg-warning-bg text-warning-text">
              <Lock size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-text-primary">
                Emergency Break-Glass Recovery Codes
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Generate 10 cryptographically hashed, single-use recovery codes persisted in PostgreSQL for emergency restoration.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={regeneratingCodes}
              onClick={onGenerateRecoveryCodes}
              className="inline-flex items-center gap-1.5 rounded-xl border border-warning bg-warning-bg px-3 py-1.5 text-xs font-semibold text-warning-text hover:opacity-90 active:scale-95 motion-safe:transition-all cursor-pointer disabled:opacity-50"
              data-testid="superadmin-mfa-generate-codes-button"
            >
              <RefreshCw size={12} className={regeneratingCodes ? 'animate-spin' : ''} />
              <span>{regeneratingCodes ? 'Regenerating...' : 'Regenerate 10 Codes'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRecoveryModal(true)}
              className="inline-flex items-center rounded-xl border border-border bg-card hover:bg-surface-hover px-3 py-1.5 text-xs font-semibold text-text-primary active:scale-95 motion-safe:transition-all cursor-pointer"
              data-testid="superadmin-mfa-view-codes-button"
            >
              <span>View Codes ({twoFA.recoveryCodes.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. SuperAdmin & Privileged Accounts MFA Enrollment Table */}
      <SuperadminSecurityMfaAccountsTable
        accounts={enrollmentAccounts}
        totalItems={enrollmentTotal}
        page={enrollmentPage}
        pageSize={enrollmentPageSize}
        search={enrollmentSearch}
        roleFilter={enrollmentRole}
        testingAccountId={testingAccountId}
        onSearchChange={onEnrollmentSearchChange}
        onRoleChange={onEnrollmentRoleChange}
        onPageChange={onEnrollmentPageChange}
        onPageSizeChange={onEnrollmentPageSizeChange}
        onTestAuth={onTestAuth}
      />

      {/* 5. Save Button */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-success hover:brightness-110 px-6 py-2.5 text-xs sm:text-sm font-bold text-on-success shadow-card motion-safe:transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          data-testid="superadmin-mfa-save-policy-button"
        >
          <ShieldCheck size={16} />
          <span>{saving ? 'Saving...' : 'Save MFA Enforcement Rules'}</span>
        </button>
      </div>

      {/* Recovery Codes Modal Dialog */}
      <SuperadminSecurityMfaRecoveryModal
        isOpen={showRecoveryModal}
        onClose={() => setShowRecoveryModal(false)}
        recoveryCodes={twoFA.recoveryCodes}
      />
    </div>
  );
}
