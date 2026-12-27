'use client';

import AdminCommunicationWhatsappTemplatesCard from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesCard';
import AdminCommunicationWhatsappTemplatesDeleteDialog from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesDeleteDialog';
import AdminCommunicationWhatsappTemplatesEditModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesEditModal';
import AdminCommunicationWhatsappTemplatesFilterBar from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesFilterBar';
import AdminCommunicationWhatsappTemplatesKpiGrid from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesKpiGrid';
import AdminCommunicationWhatsappTemplatesPagination from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesPagination';
import AdminCommunicationWhatsappTemplatesTestModal from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesTestModal';
import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import useAdminCommunicationWhatsappTemplateState from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/hooks/useAdminCommunicationWhatsappTemplatesWhatsappTemplateState';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import {
  formatAdminWhatsappTemplatePreview,
  resolveAdminWhatsappTemplateLabel,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/AdminCommunicationWhatsappTemplatesWhatsappPhoneUtils';
import { AlertTriangle, CheckCircle2, MessageSquare, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const TEMPLATES_PAGE_SIZE = 10;
const VALID_DISPATCH_MODES = new Set(['ALL', 'AUTO_API_SINGLE', 'MANUAL_FREE_WEB']);
function parseUrlPage(raw: string | null): number {
  const n = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function AdminCommunicationWhatsappTemplatesPage() {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlCategory = searchParams.get('category') ?? 'ALL';
  const urlQuery = searchParams.get('q') ?? '';
  const rawMode = (searchParams.get('dispatchMode') ?? 'ALL').toUpperCase();
  const urlDispatchMode = VALID_DISPATCH_MODES.has(rawMode) ? rawMode : 'ALL';
  const urlPage = parseUrlPage(searchParams.get('page'));
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [dispatchModeFilter, setDispatchModeFilter] = useState<string>(urlDispatchMode);
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(urlQuery);
  const [page, setPage] = useState(urlPage);
  const lastPushedUrlRef = useRef(searchParams.toString());

  useEffect(() => {
    const curStr = searchParams.toString();
    if (curStr === lastPushedUrlRef.current) return;
    lastPushedUrlRef.current = curStr;
    setSelectedCategory(urlCategory); setDispatchModeFilter(urlDispatchMode);
    setSearchQuery(urlQuery); setDebouncedSearch(urlQuery); setPage(urlPage);
  }, [searchParams, urlCategory, urlDispatchMode, urlQuery, urlPage]);

  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300); return () => clearTimeout(timer); }, [searchQuery]);
  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (selectedCategory !== 'ALL') next.set('category', selectedCategory); else next.delete('category');
    if (dispatchModeFilter !== 'ALL') next.set('dispatchMode', dispatchModeFilter); else next.delete('dispatchMode');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    if (page > 1) next.set('page', String(page)); else next.delete('page');
    const nextStr = next.toString();
    if (nextStr !== searchParams.toString()) { lastPushedUrlRef.current = nextStr; router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false }); }
  }, [selectedCategory, dispatchModeFilter, debouncedSearch, page, pathname, router, searchParams]);

  const { templates, allTemplates, isLoading, isError, errorMessage, isSaving, scopeKey, branchId, libraryName, refetch, activeId, setActiveId, showTest, setShowTest, testPhone, setTestPhone, toast, setToast, toastTimeoutRef, saveTemplate, deleteTemplate } = useAdminCommunicationWhatsappTemplateState({ category: selectedCategory, search: debouncedSearch, dispatchMode: dispatchModeFilter });

  const prevScopeKeyRef = useRef(scopeKey);
  useEffect(() => {
    if (prevScopeKeyRef.current !== scopeKey) {
      prevScopeKeyRef.current = scopeKey;
      setSelectedCategory('ALL'); setPage(1);
    }
  }, [scopeKey]);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<AdminCommunicationWhatsappTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCommunicationWhatsappTemplate | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formIcon, setFormIcon] = useState('💬');
  const [formCategory, setFormCategory] = useState('');
  const [formTrigger, setFormTrigger] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formDispatchMode, setFormDispatchMode] = useState<'auto_api_single' | 'manual_free_web'>('auto_api_single');
  const [formSnapshot, setFormSnapshot] = useState('');
  const [toastTone, setToastTone] = useState<'success' | 'error'>('success');

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToastTone(tone);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => { setToast(''); toastTimeoutRef.current = null; }, 3000);
  };

  const getTemplateLabel = useCallback(
    (tmpl: AdminCommunicationWhatsappTemplate) => resolveAdminWhatsappTemplateLabel(tmpl, t),
    [t],
  );

  const formatPreview = (rawBody: string) =>
    formatAdminWhatsappTemplatePreview(rawBody, libraryName);

  const handleTest = () => {
    const rawDigits = testPhone.replace(/\D/g, '');
    if (!/^\d{7,15}$/.test(rawDigits)) {
      const msg = typeof t.has === 'function' && t.has('WHATSAPP_TEST_PHONE_INVALID')
        ? t('WHATSAPP_TEST_PHONE_INVALID')
        : 'Enter a valid phone number (7–15 digits, with country code if outside India).';
      showToast(msg, 'error');
      return;
    }
    const waTarget = rawDigits.length === 10 && /^[6-9]/.test(rawDigits) ? `91${rawDigits}` : rawDigits;
    const activeTemplate = templates.find((tmpl) => tmpl.id === activeId);
    if (!activeTemplate) { showToast(t('WHATSAPP_TEMPLATES_LOAD_FAILED'), 'error'); return; }
    const previewText = formatPreview(activeTemplate.body);
    const waUrl = `https://wa.me/${waTarget}?text=${encodeURIComponent(previewText)}`;
    if (typeof window !== 'undefined') {
      const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (popup) popup.opener = null;
    }
    recordAdminManualWhatsappDispatch({ recipientPhone: waTarget, messageContent: previewText, messageType: 'test_template', branchId });
    showToast(t('WHATSAPP_TEST_OPENED_TOAST', { phone: waTarget }));
    setTestPhone('');
    setShowTest(false);
  };

  const copyTemplateToClipboard = (body: string, label: string) => {
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(body)
        .then(() => showToast(t('WHATSAPP_TEMPLATE_COPIED_TOAST', { label })))
        .catch(() => showToast(t('WHATSAPP_TEMPLATE_COPY_FAILED'), 'error'));
    } else {
      showToast(t('WHATSAPP_TEMPLATE_CLIPBOARD_UNAVAILABLE'), 'error');
    }
  };

  const openCreateTemplate = () => {
    const initBody = 'Hello {name},\n\nThis is an official communication regarding your seat {seat} at {libraryname}.\n\nThank you,\nAdministration';
    setEditingTemplate(null); setFormTitle(''); setFormIcon('💬'); setFormCategory('Announcements');
    setFormTrigger('Manual notification or event trigger'); setFormBody(initBody); setFormDispatchMode('auto_api_single');
    setFormSnapshot(JSON.stringify(['', '💬', 'Announcements', 'Manual notification or event trigger', initBody, 'auto_api_single']));
    setShowEditModal(true);
  };

  const openEditTemplate = (tmpl: AdminCommunicationWhatsappTemplate) => {
    const initTitle = getTemplateLabel(tmpl);
    const initIcon = tmpl.icon || '💬';
    const initCat = tmpl.category || 'General';
    const initTrig = tmpl.triggerEvent || '';
    const initMode = tmpl.dispatchMode === 'auto_api_single' ? 'auto_api_single' : 'manual_free_web';
    setEditingTemplate(tmpl); setFormTitle(initTitle); setFormIcon(initIcon); setFormCategory(initCat);
    setFormTrigger(initTrig); setFormBody(tmpl.body); setFormDispatchMode(initMode);
    setFormSnapshot(JSON.stringify([initTitle, initIcon, initCat, initTrig, tmpl.body, initMode]));
    setShowEditModal(true);
  };

  const isEditDirty = showEditModal && formSnapshot !== JSON.stringify([formTitle, formIcon, formCategory, formTrigger, formBody, formDispatchMode]);

  const handleSaveTemplate = () => {
    if (!formTitle.trim() || !formBody.trim()) {
      showToast(t('WHATSAPP_TEMPLATE_REQUIRED'), 'error');
      return;
    }
    saveTemplate(
      { editingTemplate, title: formTitle, icon: formIcon, category: formCategory, trigger: formTrigger, body: formBody, dispatchMode: formDispatchMode },
      showToast,
      () => setShowEditModal(false),
    );
  };

  const summaryTemplates = allTemplates.length > 0 ? allTemplates : templates;
  const categories = useMemo(() => {
    const nextSet = new Set<string>();
    summaryTemplates.forEach((tmpl) => {
      if (tmpl.category) nextSet.add(tmpl.category);
    });
    return Array.from(nextSet);
  }, [summaryTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return templates.filter((tmpl) => {
      const matchesCategory = selectedCategory === 'ALL' || (tmpl.category ?? '').toLowerCase() === selectedCategory.toLowerCase();
      const tmplMode = tmpl.dispatchMode === 'auto_api_single' ? 'AUTO_API_SINGLE' : 'MANUAL_FREE_WEB';
      const matchesMode = dispatchModeFilter === 'ALL' || tmplMode === dispatchModeFilter;
      const label = (getTemplateLabel(tmpl) || '').toLowerCase();
      const matchesSearch =
        q === '' || label.includes(q) || String(tmpl.templateKey ?? '').toLowerCase().includes(q) ||
        String(tmpl.body ?? '').toLowerCase().includes(q) || Boolean(tmpl.triggerEvent && tmpl.triggerEvent.toLowerCase().includes(q));
      return matchesCategory && matchesMode && matchesSearch;
    });
  }, [templates, selectedCategory, dispatchModeFilter, debouncedSearch, getTemplateLabel]);

  const totalPages = Math.max(1, Math.ceil(filteredTemplates.length / TEMPLATES_PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [page, totalPages]);

  const paginatedTemplates = filteredTemplates.slice((page - 1) * TEMPLATES_PAGE_SIZE, page * TEMPLATES_PAGE_SIZE);

  return (
    <div className="min-w-0 space-y-6">
      {isError && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text">
          <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{errorMessage || t('WHATSAPP_TEMPLATES_LOAD_FAILED')}</span></div>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('WHATSAPP_RETRY_BTN')}</span>
          </button>
        </div>
      )}

      {isLoading && templates.length === 0 && (
        <div role="status" aria-label={t('WHATSAPP_TEMPLATES_LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}
      {toast && (
        <div
          className={`fixed bottom-6 end-6 z-50 rounded-xl border bg-card px-4 py-3 text-xs font-bold text-text-primary shadow-toast flex items-center gap-2 ${toastTone === 'error' ? 'border-danger' : 'border-success'}`}
          role={toastTone === 'error' ? 'alert' : 'status'}
          aria-live={toastTone === 'error' ? 'assertive' : 'polite'}
        >
          {toastTone === 'error'
            ? <AlertTriangle size={16} className="text-danger-text shrink-0" aria-hidden="true" />
            : <CheckCircle2 size={16} className="text-success-text shrink-0" aria-hidden="true" />}
          <span>{toast}</span>
        </div>
      )}
      <AdminCommunicationWhatsappTemplatesTestModal showTest={showTest} setShowTest={setShowTest} testPhone={testPhone} setTestPhone={setTestPhone} onSendTest={handleTest} />
      <AdminCommunicationWhatsappTemplatesEditModal showEditModal={showEditModal} setShowEditModal={setShowEditModal} editingTemplate={editingTemplate} formTitle={formTitle} setFormTitle={setFormTitle} formIcon={formIcon} setFormIcon={setFormIcon} formCategory={formCategory} setFormCategory={setFormCategory} formTrigger={formTrigger} setFormTrigger={setFormTrigger} formBody={formBody} setFormBody={setFormBody} formDispatchMode={formDispatchMode} setFormDispatchMode={setFormDispatchMode} isDirty={isEditDirty} isSaving={isSaving} onSaveTemplate={handleSaveTemplate} />

      {deleteTarget && (
        <AdminCommunicationWhatsappTemplatesDeleteDialog
          targetTitle={getTemplateLabel(deleteTarget)}
          isSaving={isSaving}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteTemplate(deleteTarget.id, getTemplateLabel(deleteTarget), showToast, () => setDeleteTarget(null))}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-success-bg border border-success flex items-center justify-center text-success-text">
              <MessageSquare size={18} />
            </div>
            <span>{t('WHATSAPP_TEMPLATES_TITLE')}</span>
          </h1>
          <p className="mt-1 text-xs text-text-secondary">{t('WHATSAPP_TEMPLATES_SUBTITLE')}</p>
        </div>

        <button type="button" data-testid="admin_communication-add-template-btn" onClick={openCreateTemplate} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-on-success shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer self-start sm:self-auto">
          <Plus size={16} />
          <span>{t('WHATSAPP_NEW_TEMPLATE_BTN')}</span>
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text">
        <ShieldCheck className="h-4 w-4 text-success-text shrink-0" />
        <span><strong>{t('WHATSAPP_COST_PROTECTION_TITLE')}</strong> {t('WHATSAPP_COST_PROTECTION_TEMPLATE_DESC')}</span>
      </div>

      <AdminCommunicationWhatsappTemplatesKpiGrid templateCount={summaryTemplates.length} categoryCount={categories.length} variableCount={ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES.length} isFiltered={false} />

      <AdminCommunicationWhatsappTemplatesFilterBar
        categories={categories}
        totalCount={summaryTemplates.length}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => { setSelectedCategory(cat); setPage(1); }}
        dispatchMode={dispatchModeFilter}
        onDispatchModeChange={(mode) => { setDispatchModeFilter(mode); setPage(1); }}
        searchQuery={searchQuery}
        onSearchChange={(val) => { setSearchQuery(val); setPage(1); }}
      />

      {paginatedTemplates.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <MessageSquare size={20} className="text-text-secondary" aria-hidden="true" />
          <p className="text-sm font-semibold text-text-primary">{t('WHATSAPP_TEMPLATES_EMPTY')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {paginatedTemplates.map((template) => (
            <AdminCommunicationWhatsappTemplatesCard key={template.id} template={template} libraryName={libraryName} isSelected={activeId === template.id} onCopy={copyTemplateToClipboard} onEdit={openEditTemplate} onDelete={setDeleteTarget} onTest={(id) => { setActiveId(id); setShowTest(true); }} formatPreview={formatPreview} />
          ))}
        </div>
      )}

      <AdminCommunicationWhatsappTemplatesPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
export default AdminCommunicationWhatsappTemplatesPage;
