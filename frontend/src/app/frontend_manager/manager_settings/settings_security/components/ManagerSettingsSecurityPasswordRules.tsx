'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface PasswordChecks {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  symbol: boolean;
}

const PASSWORD_RULE_KEYS: Array<{ key: keyof PasswordChecks; labelKey: string }> = [
  { key: 'length', labelKey: 'rule_length' },
  { key: 'upper', labelKey: 'rule_upper' },
  { key: 'lower', labelKey: 'rule_lower' },
  { key: 'number', labelKey: 'rule_number' },
  { key: 'symbol', labelKey: 'rule_symbol' },
];

/** Real-time password strength requirements checklist badges. */
export function ManagerSettingsSecurityPasswordRules({ checks }: { checks: PasswordChecks }) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  return (
    <div className="flex flex-wrap gap-1.5 mt-2 text-xs">
      {PASSWORD_RULE_KEYS.map(({ key, labelKey }) => {
        const passed = checks[key];
        return (
          <span
            key={key}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium ${passed ? 'bg-success-bg text-success' : 'bg-surface-highlight text-text-secondary'}`}
          >
            {passed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
            {tUi(labelKey)}
          </span>
        );
      })}
    </div>
  );
}
