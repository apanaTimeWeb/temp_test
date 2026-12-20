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
  isAdminCommunicationPhoneNumberValid,
  resolveAdminWhatsappTemplateLabel,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/AdminCommunicationWhatsappTemplatesWhatsappPhoneUtils';
import { ADMIN_BRAND_CONFIG } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminBrandConfig';
import { AlertTriangle, CheckCircle2, MessageSquare, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const TEMPLATES_PAGE_SIZE = 10;

export function AdminCommunicationWhatsappTemplatesPage() {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') ?? 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams.toString());
    if (selectedCategory !== 'ALL') next.set('category', selectedCategory); else next.delete('category');
    if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim()); else next.delete('q');
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, { scroll: false });
    }
  }, [selectedCategory, debouncedSearch, pathname, router, searchParams]);

  const {
    templates,
    isLoading,
    isError,
    errorMessage,
    isSaving,
    refetch,
    activeId,
    setActiveId,
    showTest,
    setShowTest,
    testPhone,
    setTestPhone,
    toast,
    setToast,
    toastTimeoutRef,
    saveTemplate,
    deleteTemplate,
  } = useAdminCommunicationWhatsappTemplateState({
    category: selectedCategory,
    search: debouncedSearch,
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<AdminCommunicationWhatsappTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCommunicationWhatsappTemplate | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formTrigger, setFormTrigger] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formDispatchMode, setFormDispatchMode] = useState<'auto_api_single' | 'manual_free_web'>('manual_free_web');
  const [page, setPage] = useState(1);
  const knownCategoriesRef = useRef<Set<string>>(new Set());

  const showToast = (message: string) => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => { setToast(''); toastTimeoutRef.current = null; }, 3000);
  };

  const getTemplateLabel = useCallback(
    (tmpl: AdminCommunicationWhatsappTemplate) => resolveAdminWhatsappTemplateLabel(tmpl, t),
    [t],
  );

  const formatPreview = (rawBody: string) =>
    formatAdminWhatsappTemplatePreview(rawBody, ADMIN_BRAND_CONFIG.displayName || 'Smart Library');

  const handleTest = () => {
    if (!isAdminCommunicationPhoneNumberValid(testPhone)) {
      showToast(t('WHATSAPP_TEST_PHONE_INVALID'));
      return;
    }
    const activeTemplate = templates.find((tmpl) => tmpl.id === activeId) || templates[0];
    if (!activeTemplate) { showToast(t('WHATSAPP_TEMPLATES_LOAD_FAILED')); return; }
    const rawDigits = testPhone.replace(/\D/g, '');
    const sanitizedPhone = rawDigits.length === 12 && rawDigits.startsWith('91') ? rawDigits.slice(2) : rawDigits;
    const waUrl = `https://wa.me/91${sanitizedPhone}?text=${encodeURIComponent(formatPreview(activeTemplate.body))}`;
    if (typeof window !== 'undefined') window.open(waUrl, '_blank', 'noopener,noreferrer');
    showToast(`Test dispatch opened in WhatsApp Web for +91 ${sanitizedPhone}`);
    setShowTest(false);
  };

  const copyTemplateToClipboard = (body: string, label: string) => {
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(body)
        .then(() => showToast(`"${label}" template copied to clipboard`))
        .catch(() => undefined);
    } else {
      showToast('Template copied');
    }
  };

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setFormTitle('');
    setFormCategory('Announcements');
    setFormTrigger('Manual notification or event trigger');
    setFormBody('Hello {name},\n\nThis is an official communication regarding your seat {seat} at {libraryname}.\n\nThank you,\nAdministration');
    setFormDispatchMode('manual_free_web');
    setShowEditModal(true);
  };

  const openEditTemplate = (tmpl: AdminCommunicationWhatsappTemplate) => {
    setEditingTemplate(tmpl);
    setFormTitle(getTemplateLabel(tmpl));
    setFormCategory(tmpl.category || 'General');
    setFormTrigger(tmpl.triggerEvent || '');
    setFormBody(tmpl.body);
    setFormDispatchMode(tmpl.dispatchMode === 'auto_api_single' ? 'auto_api_single' : 'manual_free_web');
    setShowEditModal(true);
  };

  const handleSaveTemplate = () => {
    if (!formTitle.trim() || !formBody.trim()) {
      showToast(t('WHATSAPP_TEMPLATE_REQUIRED'));
      return;
    }
    saveTemplate(
      { editingTemplate, title: formTitle, category: formCategory, trigger: formTrigger, body: formBody, dispatchMode: formDispatchMode },
      showToast,
      () => setShowEditModal(false),
    );
  };

  const categories = useMemo(() => {
    const nextSet = new Set<string>(knownCategoriesRef.current);
    templates.forEach((tmpl) => {
      if (tmpl.category) nextSet.add(tmpl.category);
    });
    knownCategoriesRef.current = nextSet;
    return Array.from(nextSet);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return templates.filter((tmpl) => {
      const matchesCategory = selectedCategory === 'ALL' || tmpl.category === selectedCategory;
      const label = (getTemplateLabel(tmpl) || '').toLowerCase();
      const matchesSearch =
        q === '' ||
        String(tmpl.id ?? '').toLowerCase().includes(q) ||
        label.includes(q) ||
        String(tmpl.body ?? '').toLowerCase().includes(q) ||
        Boolean(tmpl.triggerEvent && tmpl.triggerEvent.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [templates, selectedCategory, debouncedSearch, getTemplateLabel]);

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
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('WHATSAPP_RETRY_BTN')}</span>
          </button>
        </div>
      )}

      {isLoading && templates.length === 0 && (
        <div role="status" aria-label={t('WHATSAPP_TEMPLATES_LOADING_ARIA')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}
      {toast && (
        <div
          className="fixed bottom-6 right-6 z-50 rounded-xl border border-success bg-card px-4 py-3 text-xs font-bold text-text-primary shadow-toast flex items-center gap-2"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={16} className="text-success-text shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      <AdminCommunicationWhatsappTemplatesTestModal showTest={showTest} setShowTest={setShowTest} testPhone={testPhone} setTestPhone={setTestPhone} onSendTest={handleTest} />
      <AdminCommunicationWhatsappTemplatesEditModal
        showEditModal={showEditModal}
        setShowEditModal={setShowEditModal}
        editingTemplate={editingTemplate}
        formTitle={formTitle}
        setFormTitle={setFormTitle}
        formCategory={formCategory}
        setFormCategory={setFormCategory}
        formTrigger={formTrigger}
        setFormTrigger={setFormTrigger}
        formBody={formBody}
        setFormBody={setFormBody}
        formDispatchMode={formDispatchMode}
        setFormDispatchMode={setFormDispatchMode}
        isSaving={isSaving}
        onSaveTemplate={handleSaveTemplate}
      />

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

        <button type="button" data-testid="admin_communication-add-template-btn" onClick={openCreateTemplate} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-on-success shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-all cursor-pointer self-start sm:self-auto">
          <Plus size={16} />
          <span>{t('WHATSAPP_NEW_TEMPLATE_BTN')}</span>
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text">
        <ShieldCheck className="h-4 w-4 text-success-text shrink-0" />
        <span><strong>{t('WHATSAPP_COST_PROTECTION_TITLE')}</strong> {t('WHATSAPP_COST_PROTECTION_TEMPLATE_DESC')}</span>
      </div>

      <AdminCommunicationWhatsappTemplatesKpiGrid templateCount={templates.length} categoryCount={categories.length} variableCount={ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES.length} />

      <AdminCommunicationWhatsappTemplatesFilterBar
        categories={categories}
        totalCount={templates.length}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => { setSelectedCategory(cat); setPage(1); }}
        searchQuery={searchQuery}
        onSearchChange={(val) => { setSearchQuery(val); setPage(1); }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {paginatedTemplates.map((template) => (
          <AdminCommunicationWhatsappTemplatesCard key={template.id} template={template} isSelected={activeId === template.id} onCopy={copyTemplateToClipboard} onEdit={openEditTemplate} onDelete={setDeleteTarget} onTest={(id) => { setActiveId(id); setShowTest(true); }} formatPreview={formatPreview} />
        ))}
      </div>

      <AdminCommunicationWhatsappTemplatesPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
export default AdminCommunicationWhatsappTemplatesPage;
