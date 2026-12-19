// RESPONSIBILITY: Renders accessible role selector tabs and destination summary banner for sign-in navigation context.
'use client';

import type { ReactNode } from 'react';
import { Shield, Users, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PublicAuthRole } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

export interface RoleOptionConfig {
  id: PublicAuthRole;
  label: string;
}

const ROLE_ICONS: Record<PublicAuthRole, ReactNode> = {
  superadmin: <Shield size={18} strokeWidth={2} aria-hidden="true" />,
  admin: <Zap size={18} strokeWidth={2} aria-hidden="true" />,
  manager: <Users size={18} strokeWidth={2} aria-hidden="true" />,
};

const ROLE_ICON_TONES: Record<PublicAuthRole, string> = {
  superadmin: 'text-primary-text',
  admin: 'text-info-text',
  manager: 'text-success-text',
};

const ROLE_BANNER_COLORS: Record<PublicAuthRole, string> = {
  superadmin: 'bg-primary-subtle border-border text-primary-text',
  admin: 'bg-info-bg border-info text-info-text',
  manager: 'bg-success-bg border-success text-success-text',
};

interface PublicAuthSignInRoleSelectorProps {
  roles: readonly RoleOptionConfig[];
  selectedRole: RoleOptionConfig;
  disabled: boolean;
  onSelect: (role: RoleOptionConfig) => void;
}

/** Accessible Super Admin / Admin / Manager quick role selector tabs and destination banner. */
export default function PublicAuthSignInRoleSelector({
  roles,
  selectedRole,
  disabled,
  onSelect,
}: PublicAuthSignInRoleSelectorProps) {
  const t = useTranslations('AUTH');

  return (
    <>
      <div
        role="group"
        aria-label={t('LOGIN.roleLabel')}
        className="mb-3 grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-input p-1"
      >
        {roles.map((role) => {
          const isActive = selectedRole.id === role.id;
          return (
            <button
              key={role.id}
              type="button"
              id={`role-btn-${role.id}`}
              data-testid={`auth-login-role-${role.id}-select`}
              aria-pressed={isActive}
              disabled={disabled}
              onClick={() => onSelect(role)}
              className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-xs font-bold motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60 ${
                isActive
                  ? 'border-border bg-card text-text-primary shadow-card'
                  : 'border-transparent bg-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <span className={ROLE_ICON_TONES[role.id]}>{ROLE_ICONS[role.id]}</span>
              <span className="truncate">{t(`ROLES.${role.id}.label`)}</span>
            </button>
          );
        })}
      </div>

      <div
        className={`${ROLE_BANNER_COLORS[selectedRole.id]} mb-3.5 flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs`}
      >
        <span className={`shrink-0 ${ROLE_ICON_TONES[selectedRole.id]}`} aria-hidden="true">
          {ROLE_ICONS[selectedRole.id]}
        </span>
        <div className="min-w-0 flex-1">
          <span className="block truncate text-xs font-bold text-text-primary">
            {t(`ROLES.${selectedRole.id}.label`)} {t('LOGIN.portalSuffix')}
          </span>
          <span className="block truncate text-xs text-text-secondary">
            {t('LOGIN.destinationPrefix')} {t(`ROLES.${selectedRole.id}.description`)}
          </span>
        </div>
      </div>
    </>
  );
}
