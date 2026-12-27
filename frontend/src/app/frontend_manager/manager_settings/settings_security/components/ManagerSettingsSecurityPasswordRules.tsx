'use client';

import { DEFAULT_MANAGER_PASSWORD_POLICY } from '@/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecuritySchema';
import type { ManagerPasswordPolicyRule } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface PasswordChecks {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  symbol: boolean;
}

/** Real-time password strength requirements checklist badges synced with platform password policy. */
export function ManagerSettingsSecurityPasswordRules({
  checks,
  passwordPolicy,
}: {
  checks: PasswordChecks;
  passwordPolicy?: ManagerPasswordPolicyRule | null;
}) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const minLength = Math.min(128, Math.max(8, passwordPolicy?.minLength ?? DEFAULT_MANAGER_PASSWORD_POLICY.minLength));
  const requireUpper = passwordPolicy?.requireUpper ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireUpper;
  const requireLower = passwordPolicy?.requireLower ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireLower;
  const requireNumbers = passwordPolicy?.requireNumbers ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireNumbers;
  const requireSymbol = passwordPolicy?.requireSymbol ?? DEFAULT_MANAGER_PASSWORD_POLICY.requireSymbol;

  const rules: Array<{ key: keyof PasswordChecks; label: string; enabled: boolean }> = [
    { key: 'length', label: tUi('rule_length_dynamic', { count: minLength }), enabled: true },
    { key: 'upper', label: tUi('rule_upper'), enabled: requireUpper },
    { key: 'lower', label: tUi('rule_lower'), enabled: requireLower },
    { key: 'number', label: tUi('rule_number'), enabled: requireNumbers },
    { key: 'symbol', label: tUi('rule_symbol'), enabled: requireSymbol },
  ];

  return (
    <div className="flex flex-wrap gap-1.5 mt-2 text-xs" data-testid="manager_settings_security-password-rules">
      {rules
        .filter((rule) => rule.enabled)
        .map(({ key, label }) => {
          const passed = checks[key];
          return (
            <span
              key={key}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium ${
                passed ? 'bg-success-bg text-success-text' : 'bg-surface-highlight text-text-secondary'
              }`}
            >
              {passed ? <CheckCircle2 size={11} aria-hidden="true" /> : <XCircle size={11} aria-hidden="true" />}
              {label}
            </span>
          );
        })}
    </div>
  );
}
