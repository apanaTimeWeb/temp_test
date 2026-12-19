// RESPONSIBILITY: Render the accessible empty-state presentation for assets_register.

import type { ManagerAssetsRegisterEmptyStateProps } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';

export function ManagerAssetsRegisterEmptyState({
  children,
  className = 'flex flex-col items-center justify-center gap-2 py-8 text-center text-text-secondary',
  testId = 'manager_assets_register-empty-state',
}: ManagerAssetsRegisterEmptyStateProps) {
  return (
    <div role="status" aria-live="polite" data-testid={testId} className={className}>
      {children}
    </div>
  );
}
