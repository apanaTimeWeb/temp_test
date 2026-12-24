'use client';

/** Responsibility: Superadmin Security Password Policy Panels; full PostgreSQL-persisted management of password complexity, expiration, history, hashing algorithms (Argon2id/bcrypt), and strength evaluation. */
import { useSuperadminSecurityPasswordPolicyValidationMessage } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/hooks/useSuperadminSecurityPasswordPolicyValidationMessage';
import { KeyRound, Calendar, ShieldCheck, Cpu, History, CheckCircle2 } from 'lucide-react';
import type { SuperadminSecurityPolicyPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_password_policy/types/SuperadminSecurityPasswordPolicyPolicyPanelsComponentTypes';
import SuperadminSecurityPasswordStrengthEvaluator from '@/app/frontend_superadmin/superadmin_security/security_password_policy/components/SuperadminSecurityPasswordStrengthEvaluator';

export default function SuperadminSecurityPasswordPolicyPolicyPanels({
  activeTab,
  passwordRegister,
  passwordErrors,
  watchedValues,
  setPolicyValue,
  saving = false,
  handleSave,
}: SuperadminSecurityPolicyPanelsProps) {
  const translateValidationMessage = useSuperadminSecurityPasswordPolicyValidationMessage();

  if (activeTab !== 'Password Policy') return null;

  const hashingAlgorithm = watchedValues.hashingAlgorithm ?? 'Argon2id';
  const preventHistoryCount = watchedValues.preventHistoryCount ?? 5;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl space-y-4 motion-safe:animate-fade-in motion-reduce:animate-none">
      {/* 1. Header & Summary */}
      <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
            <KeyRound size={20} className="shrink-0 text-primary-text" aria-hidden="true" />
            <span>SuperAdmin &amp; Privileged Accounts Password Policy</span>
          </h2>
          <p className="text-xs text-text-secondary">
            Enforces strict password complexity, expiration limits, history prevention, and modern cryptographic hashing.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text shrink-0 self-start sm:self-auto">
          <ShieldCheck size={13} aria-hidden="true" />
          NIST 800-63B Compliant
        </span>
      </div>

      {/* 2. Core Complexity Rules */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
          Character &amp; Complexity Standards
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex items-center justify-between gap-2 p-3.5 border border-border bg-surface rounded-2xl shadow-sm">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">Require Uppercase Letters</h4>
              <p className="text-xs text-text-secondary mt-0.5">At least one uppercase character (A-Z)</p>
            </div>
            <label className="sa-toggle cursor-pointer shrink-0">
              <input
                id="security-password-require-uppercase"
                type="checkbox"
                aria-label="Require Uppercase Letters"
                {...passwordRegister('upper')}
                data-testid="superadmin-password-uppercase-toggle"
              />
              <span className="sa-slider"></span>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 p-3.5 border border-border bg-surface rounded-2xl shadow-sm">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">Require Lowercase Letters</h4>
              <p className="text-xs text-text-secondary mt-0.5">At least one lowercase character (a-z)</p>
            </div>
            <label className="sa-toggle cursor-pointer shrink-0">
              <input
                id="security-password-require-lowercase"
                type="checkbox"
                aria-label="Require Lowercase Letters"
                {...passwordRegister('requireLowercase')}
                data-testid="superadmin-password-lowercase-toggle"
              />
              <span className="sa-slider"></span>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 p-3.5 border border-border bg-surface rounded-2xl shadow-sm">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">Require Numeric Digits</h4>
              <p className="text-xs text-text-secondary mt-0.5">At least one numerical digit (0-9)</p>
            </div>
            <label className="sa-toggle cursor-pointer shrink-0">
              <input
                id="security-password-require-numbers"
                type="checkbox"
                aria-label="Require Numeric Digits"
                {...passwordRegister('requireNumbers')}
                data-testid="superadmin-password-numbers-toggle"
              />
              <span className="sa-slider"></span>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 p-3.5 border border-border bg-surface rounded-2xl shadow-sm">
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-text-primary">Require Special Symbols</h4>
              <p className="text-xs text-text-secondary mt-0.5">At least one punctuation or symbol (!@#$%)</p>
            </div>
            <label className="sa-toggle cursor-pointer shrink-0">
              <input
                id="security-password-require-special"
                type="checkbox"
                aria-label="Require Special Symbols"
                {...passwordRegister('symbol')}
                data-testid="superadmin-password-special-toggle"
              />
              <span className="sa-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* 3. Password Length & Rotation Lifecycles */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
          <Calendar size={16} className="text-primary-text" aria-hidden="true" />
          <span>Length Constraints &amp; Rotation Lifecycles</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 border border-border bg-surface rounded-2xl shadow-sm">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="security-min-password-length" className="text-xs font-semibold text-text-primary">
              Minimum Length (Characters)
            </label>
            <input
              id="security-min-password-length"
              type="number"
              step={1}
              min={8}
              max={128}
              className="rounded-xl border border-border bg-input min-h-11 px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
              {...passwordRegister('length', { valueAsNumber: true })}
              data-testid="superadmin-password-min-length-input"
            />
            {passwordErrors.length?.message && (
              <p className="text-xs text-danger-text font-medium">{translateValidationMessage(passwordErrors.length.message)}</p>
            )}
            <p className="text-xs text-text-secondary">NIST recommends 12+ for privileged roles</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="security-password-expiry-days" className="text-xs font-semibold text-text-primary">
              Password Expiration (Days)
            </label>
            <input
              id="security-password-expiry-days"
              type="number"
              step={1}
              min={1}
              max={365}
              className="rounded-xl border border-border bg-input min-h-11 px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
              {...passwordRegister('expiry', { valueAsNumber: true })}
              data-testid="superadmin-password-expiry-days-input"
            />
            {passwordErrors.expiry?.message && (
              <p className="text-xs text-danger-text font-medium">{translateValidationMessage(passwordErrors.expiry.message)}</p>
            )}
            <p className="text-xs text-text-secondary">Forces rotation every {watchedValues.expiry ?? 90} days</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="security-password-history-count" className="text-xs font-semibold text-text-primary flex items-center gap-1">
              <History size={13} className="text-primary-text" aria-hidden="true" />
              <span>Prevent History Reuse</span>
            </label>
            <input
              id="security-password-history-count"
              type="number"
              step={1}
              min={1}
              max={24}
              {...passwordRegister('preventHistoryCount', { valueAsNumber: true })}
              className="rounded-xl border border-border bg-input min-h-11 px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
            {passwordErrors.preventHistoryCount?.message && (
              <p className="text-xs text-danger-text font-medium">
                {translateValidationMessage(passwordErrors.preventHistoryCount.message)}
              </p>
            )}
            <p className="text-xs text-text-secondary">Disallows reuse of previous {preventHistoryCount} passwords</p>
          </div>
        </div>
      </div>

      {/* 4. Modern Cryptographic Storage & Hashing Engine */}
      <div className="p-4 sm:p-5 border border-border bg-surface rounded-2xl shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-info-bg border border-border text-info-text shrink-0">
              <Cpu size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-text-primary">
                Modern Cryptographic Password Hashing Engine
              </h3>
              <p className="text-xs text-text-secondary">
                OWASP &amp; FIPS compliant password storage algorithms with memory-hard brute-force resistance.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={hashingAlgorithm === 'Argon2id'}
              onClick={() =>
                setPolicyValue('hashingAlgorithm', 'Argon2id', { shouldDirty: true, shouldValidate: true })
              }
              className={`inline-flex min-h-11 items-center px-3 py-2 text-xs font-bold rounded-xl border motion-safe:transition-all cursor-pointer ${
                hashingAlgorithm === 'Argon2id'
                  ? 'border-border-focus bg-info-bg text-info-text shadow-sm'
                  : 'border-border bg-card text-text-secondary hover:text-text-primary'
              }`}
            >
              Argon2id (Winner PHC)
            </button>
            <button
              type="button"
              aria-pressed={hashingAlgorithm === 'bcrypt'}
              onClick={() =>
                setPolicyValue('hashingAlgorithm', 'bcrypt', { shouldDirty: true, shouldValidate: true })
              }
              className={`inline-flex min-h-11 items-center px-3 py-2 text-xs font-bold rounded-xl border motion-safe:transition-all cursor-pointer ${
                hashingAlgorithm === 'bcrypt'
                  ? 'border-border-focus bg-info-bg text-info-text shadow-sm'
                  : 'border-border bg-card text-text-secondary hover:text-text-primary'
              }`}
            >
              bcrypt (Work Factor 12)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-border bg-card">
            <span className="text-xs text-text-secondary font-semibold block">Algorithm &amp; Mode</span>
            <p className="text-xs font-bold text-info-text mt-0.5">
              {hashingAlgorithm === 'Argon2id' ? 'Argon2id (RFC 9106)' : 'bcrypt ($2b$)'}
            </p>
            <p className="text-xs text-text-secondary mt-0.5">Side-channel &amp; GPU resistant</p>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card">
            <span className="text-xs text-text-secondary font-semibold block">Work / Memory Cost</span>
            <p className="text-xs font-bold text-text-primary mt-0.5">
              {hashingAlgorithm === 'Argon2id' ? '64 MiB (65,536 KiB)' : 'Cost Factor 12 (4,096 r)'}
            </p>
            <p className="text-xs text-text-secondary mt-0.5">Exhausts ASIC memory</p>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card">
            <span className="text-xs text-text-secondary font-semibold block">Salt Entropy</span>
            <p className="text-xs font-bold text-text-primary mt-0.5">128-bit CSPRNG Salt</p>
            <p className="text-xs text-text-secondary mt-0.5">Unique salt per hash</p>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card">
            <span className="text-xs text-text-secondary font-semibold block">Plaintext Storage</span>
            <p className="text-xs font-bold text-success-text flex items-center gap-1 mt-0.5">
              <CheckCircle2 size={12} />
              Zero Plaintext Ever
            </p>
            <p className="text-xs text-text-secondary mt-0.5">Never logged or cached</p>
          </div>
        </div>
      </div>

      {/* 5. Live Password Strength & Crack Time Simulator */}
      <SuperadminSecurityPasswordStrengthEvaluator />

      {/* 6. Save Button */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-6 py-2.5 text-xs sm:text-sm font-bold text-on-primary shadow-sm motion-safe:transition-all motion-safe:active:scale-[0.98] cursor-pointer disabled:opacity-50"
          data-testid="superadmin-security-security-policy-panels-enforce-policy-10"
        >
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Enforce Password & Hashing Policy'}</span>
        </button>
      </div>
    </div>
  );
}
