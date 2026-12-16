'use client';

import type { ReactNode } from 'react';
import { Shield, Users, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PublicAuthRole } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

export interface RoleOptionConfig {
  id: PublicAuthRole;
  label: string;
  icon: string;
}

const ROLE_ICONS: Record<PublicAuthRole, ReactNode> = {
  superadmin: <Shield size={15} className="text-primary-text" />,
  admin: <Zap size={15} className="text-info-text" />,
  manager: <Users size={15} className="text-success-text" />,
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
      <div className="role-selector-track grid grid-cols-3 gap-1.5 mb-3 p-1 rounded-xl border border-border">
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
              className={`py-2 px-1 rounded-lg text-xs font-bold motion-safe:transition-all motion-safe:duration-fast flex flex-col items-center gap-1 role-tab cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                isActive ? 'role-tab-active' : ''
              }`}
            >
              <span>{ROLE_ICONS[role.id]}</span>
              <span>{t(`ROLES.${role.id}.label`)}</span>
            </button>
          );
        })}
      </div>

      <div
        className={`${ROLE_BANNER_COLORS[selectedRole.id]} border rounded-lg px-3 py-1.5 flex items-center gap-2 mb-3.5 text-xs`}
      >
        <span className="text-sm shrink-0" aria-hidden="true">{selectedRole.icon}</span>
        <div className="min-w-0 flex-1">
          <span className="font-bold text-text-primary text-xs block truncate">
            {t(`ROLES.${selectedRole.id}.label`)} {t('LOGIN.portalSuffix')}
          </span>
          <span className="text-xs text-secondary block truncate">
            {t('LOGIN.destinationPrefix')} {t(`ROLES.${selectedRole.id}.description`)}
          </span>
        </div>
      </div>
    </>
  );
}
