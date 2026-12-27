'use client';

import AdminStaffDirectoryViewSIDEBARNAVIGATIONSection from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryViewSIDEBARNAVIGATIONSection';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import useAdminStaffDirectory from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectory';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminStaffDirectoryMain() {
  const model = useAdminStaffDirectory();
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { viewingManager, setViewingManager, activeTab, setActiveTab, isLoading, hasLoadError, loadErrorMessage, retryLoadManagers } = model;
  return (
    <AdminErrorBoundary
      title={t('LOAD_ERROR')}
      description={t('PAGE_SUBTITLE')}
      retryLabel={t('RETRY_LOAD')}
    >
      <div className="motion-safe:transition-opacity motion-safe:duration-base admin-shared-page-container">
        {isLoading && <p role="status" aria-live="polite" className="mb-4 rounded-md border border-border bg-card p-3 text-text-secondary">{t('LOADING')}</p>}
        {hasLoadError && (
          <div role="alert" className="mb-4 rounded-md border border-danger-text bg-danger-bg p-3">
            <p className="text-danger-text">{loadErrorMessage || t('LOAD_ERROR')}</p>
            <button type="button" className="admin-btn-outline mt-2 min-h-11" onClick={() => { void retryLoadManagers(); }}>
              {t('RETRY_LOAD')}
            </button>
          </div>
        )}

        <div className="admin-shared-toolbar flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {viewingManager && (
              <button
                type="button"
                aria-label={t('BACK_TO_LIST')}
                title={t('BACK_TO_LIST')}
                data-testid="admin_staff_directory-AdminStaffDirectoryView-control-001"
                className="admin-btn-icon min-h-11 min-w-11"
                onClick={() => setViewingManager(null)}
              >
                <ArrowLeft size={18} strokeWidth={2} />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="admin-shared-page-title">
                {viewingManager ? (viewingManager.id.startsWith('STF') ? t('STAFF_TITLE', { name: viewingManager.name }) : t('MANAGER_TITLE', { name: viewingManager.name })) : t('PAGE_TITLE')}
              </h1>
              <p className="admin-shared-page-subtitle">
                {viewingManager ? `${viewingManager.role ? `${viewingManager.role} · ` : ''}ID: ${viewingManager.id} | ${viewingManager.branch}` : t('PAGE_SUBTITLE')}
              </p>
            </div>
          </div>
          {!viewingManager && activeTab !== 'add' && (
            <button
              type="button"
              data-testid="admin_staff_directory-header-add-manager-btn"
              onClick={() => setActiveTab('add')}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>{t('NAV_ADD')}</span>
            </button>
          )}
        </div>

        <AdminStaffDirectoryViewSIDEBARNAVIGATIONSection model={model} />
      </div>
    </AdminErrorBoundary>
  );
}
