'use client';

import AdminStaffDirectoryAuditSection from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAuditSection';
import AdminStaffDirectoryCreateManagerForm from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryCreateManagerForm';
import AdminStaffDirectoryDetailLogsSection from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryDetailLogsSection';
import { AdminStaffDirectoryKpiGrid } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryKpiGrid';
import {
  AdminStaffDirectoryManagerTable,
  type AdminStaffDirectoryManagerTableProps,
} from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryManagerTable';
import type {
  AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSectionProps,
  AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionProps,
} from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import type { AdminStaffDirectoryTab } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

export { AdminStaffDirectoryManagerTable };
export type { AdminStaffDirectoryManagerTableProps };

/** Owns primary navigation buttons; the selected view is delegated to the feature's section orchestrator. */
export default function AdminStaffDirectoryViewSIDEBARNAVIGATIONSection({ model }: AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { activeTab, setActiveTab, viewingManager, navItems, managerCounts } = model;
  const [isAddFormDirty, setIsAddFormDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<AdminStaffDirectoryTab | null>(null);

  const handleTabClick = useCallback((nextTab: AdminStaffDirectoryTab) => {
    if (activeTab === 'add' && isAddFormDirty && nextTab !== 'add') {
      setPendingTab(nextTab);
      return;
    }
    setActiveTab(nextTab);
  }, [activeTab, isAddFormDirty, setActiveTab]);

  const confirmTabSwitch = () => {
    const dest = pendingTab;
    setIsAddFormDirty(false);
    setPendingTab(null);
    if (dest) setActiveTab(dest);
  };

  return (
    <div className="space-y-6">
      {!viewingManager && (
        <>
          <AdminStaffDirectoryKpiGrid managerCounts={managerCounts} />

          <nav aria-label={t('NAVIGATION_LABEL')} className="admin-card flex flex-wrap gap-2">
            {navItems.filter((item) => item.id !== 'add').map((item) => (
              <button
                type="button"
                data-testid={`admin_staff_directory-AdminStaffDirectoryViewSIDEBARNAVIGATIONSection-navigation-${item.id}`}
                key={item.id}
                aria-current={activeTab === item.id ? 'page' : undefined}
                aria-pressed={activeTab === item.id}
                onClick={() => handleTabClick(item.id)}
                className={`admin-tab-button min-h-11 ${activeTab === item.id ? 'admin-tab-button-active' : ''}`}
              >
                <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md motion-safe:transition-transform ${activeTab === item.id ? 'bg-info-bg text-primary-text shadow-card' : 'bg-surface text-text-secondary'}`}>
                  <item.icon size={15} aria-hidden="true" />
                </span>
                {t(item.labelKey)}
              </button>
            ))}
          </nav>
        </>
      )}
      <AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSection model={model} onAddFormDirtyChange={setIsAddFormDirty} />
      <Dialog open={pendingTab !== null} onOpenChange={(open) => { if (!open) setPendingTab(null); }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('UNSAVED_CHANGES_TITLE')}</DialogTitle>
          <DialogDescription>{t('UNSAVED_CHANGES_DESCRIPTION')}</DialogDescription>
          <DialogFooter>
            <button type="button" className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => setPendingTab(null)}>{t('UNSAVED_CHANGES_STAY')}</button>
            <button type="button" className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={confirmTabSwitch}>{t('UNSAVED_CHANGES_LEAVE')}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export type { AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionProps };

/** Route-level composition only; list, audit, form and selected-manager detail visual sections are independently owned. */
export function AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSection({ model, onAddFormDirtyChange }: AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSectionProps & { onAddFormDirtyChange?: (isDirty: boolean) => void }) {
  const { activeTab, viewingManager, setManagerDetailTab, dummyManagers, handleAddManager, openManagerDetails } = model;
  const listTab = activeTab === 'all' || activeTab === 'staff' || activeTab === 'active' || activeTab === 'suspended' || activeTab === 'deactivated' ? activeTab : null;
  const auditTab = activeTab === 'sessions' || activeTab === 'history' || activeTab === 'activity' ? activeTab : null;

  return (
    <div>
      {!viewingManager && listTab && <AdminStaffDirectoryManagerTable tab={listTab} managers={dummyManagers} onSelectManager={openManagerDetails} onUpdateStatus={model.handleUpdateManagerStatus} onEditProfile={model.handleEditStaffProfile} onUploadPhoto={model.handleUploadStaffPhoto} dateFrom={model.dateFrom} dateTo={model.dateTo} onDateFromChange={model.setDateFrom} onDateToChange={model.setDateTo} isSavingProfile={model.isSavingProfile} onResetPassword={model.handleResetStaffPassword} isResettingPassword={model.isResettingPassword} onDelete={model.handleDeleteStaff} isDeleting={model.isDeleting} />}

      {!viewingManager && activeTab === 'add' && <AdminStaffDirectoryCreateManagerForm onCreate={handleAddManager} onUploadPhoto={model.handleUploadStaffPhoto} canCreate={true} onDirtyChange={onAddFormDirtyChange} onCreatedFlowComplete={() => model.setActiveTab('all')} />}

      {!viewingManager && auditTab && <AdminStaffDirectoryAuditSection tab={auditTab} />}

      {viewingManager && <AdminStaffDirectoryDetailLogsSection model={model} onBack={() => setManagerDetailTab('overview')} />}
    </div>
  );
}

export type { AdminStaffDirectoryViewSIDEBARNAVIGATIONSectionMAINLISTVIEWSSectionProps };
