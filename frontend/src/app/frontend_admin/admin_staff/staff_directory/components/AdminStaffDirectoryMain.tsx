'use client';

import AdminStaffDirectoryViewSIDEBARNAVIGATIONSection from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryViewSIDEBARNAVIGATIONSection';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import useAdminStaffDirectory from '@/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectory';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function AdminStaffDirectoryMain() {
  const model = useAdminStaffDirectory();
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { viewingManager, setViewingManager, isLoading, hasLoadError, loadErrorMessage, retryLoadManagers } = model;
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

        <div className="admin-shared-toolbar">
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
          <div>
            <h1 className="admin-shared-page-title">
              {viewingManager ? (viewingManager.id.startsWith('STF') ? t('STAFF_TITLE', { name: viewingManager.name }) : t('MANAGER_TITLE', { name: viewingManager.name })) : t('PAGE_TITLE')}
            </h1>
            <p className="admin-shared-page-subtitle">
              {viewingManager ? `${viewingManager.role ? `${viewingManager.role} · ` : ''}ID: ${viewingManager.id} | ${viewingManager.branch}` : t('PAGE_SUBTITLE')}
            </p>
          </div>
        </div>

        <AdminStaffDirectoryViewSIDEBARNAVIGATIONSection model={model} />
      </div>
    </AdminErrorBoundary>
  );
}
