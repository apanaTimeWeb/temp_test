'use client';
// RESPONSIBILITY: Query state and UI selections for communication_whatsapp_templates.
// DATA FLOW: communication_whatsapp_templates route/container -> this hook -> TanStack Query -> API -> backend controller.

import { fetchAdminWhatsappTemplates } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import {
  adminCommunicationWhatsappTemplatesQueryKeys,
  buildWhatsappTemplatesScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import { useAdminCommunicationWhatsappTemplatesMutations } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/hooks/useAdminCommunicationWhatsappTemplatesMutations';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function useAdminCommunicationWhatsappTemplateState(filters?: {
  category?: string;
  search?: string;
  dispatchMode?: string;
}) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const { selectedBranch } = useAdminBranch();
  const branchInfo = selectedBranch as { id?: string; libraryId?: string } | null;
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setCurrentUser(getCurrentUser('admin'));
    setIsHydrated(true);
  }, []);

  const currentUserTenantId = typeof currentUser?.tenantId === 'string'
    ? currentUser.tenantId
    : typeof currentUser?.libraryId === 'string'
      ? currentUser.libraryId
      : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const scope = useMemo(
    () => ({
      role: currentUser?.role ?? 'admin',
      libraryId: branchInfo?.libraryId ?? currentUserTenantId ?? null,
      branchId: branchInfo?.id ?? null,
      userId: currentUserId,
    }),
    [currentUser?.role, currentUserTenantId, currentUserId, branchInfo?.libraryId, branchInfo?.id],
  );
  const scopeKey = buildWhatsappTemplatesScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);

  const [activeId, setActiveId] = useState('');
  const [showTest, setShowTest] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [toast, setToast] = useState('');
  const toastTimeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    },
    [],
  );

  const hasFilters = Boolean(
    (filters?.category && filters.category !== 'ALL') ||
    (filters?.dispatchMode && filters.dispatchMode !== 'ALL') ||
    filters?.search?.trim(),
  );

  const query = useQuery({
    queryKey: adminCommunicationWhatsappTemplatesQueryKeys.list(scope, filters),
    queryFn: () =>
      fetchAdminWhatsappTemplates({
        category: filters?.category,
        search: filters?.search,
        dispatchMode: filters?.dispatchMode,
      }),
    enabled: isHydrated,
    placeholderData: (previousData) => (prevScopeRef.current === scopeKey ? previousData : undefined),
  });

  const allTemplatesQuery = useQuery({
    queryKey: adminCommunicationWhatsappTemplatesQueryKeys.list(scope),
    queryFn: () => fetchAdminWhatsappTemplates(),
    enabled: isHydrated && hasFilters,
    placeholderData: (previousData) => (prevScopeRef.current === scopeKey ? previousData : undefined),
  });

  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const templates = useMemo(() => query.data ?? [], [query.data]);
  const allTemplates = useMemo(
    () => (hasFilters ? (allTemplatesQuery.data ?? []) : templates),
    [hasFilters, allTemplatesQuery.data, templates],
  );

  useEffect(() => {
    if (templates[0]?.id && !templates.some((item) => item.id === activeId)) {
      setActiveId(templates[0].id);
    }
  }, [templates, activeId]);

  const { isSaving, saveTemplate, deleteTemplate } = useAdminCommunicationWhatsappTemplatesMutations(scope);

  const errorMessage = query.isError
    ? resolveAdminCommunicationWhatsappTemplatesErrorMessage(query.error, {
        network: t('WHATSAPP_TEMPLATE_ERROR_NETWORK'),
        timeout: t('WHATSAPP_TEMPLATE_ERROR_TIMEOUT'),
        generic: t('WHATSAPP_TEMPLATES_LOAD_FAILED'),
      })
    : '';

  const libraryName = typeof currentUser?.libraryName === 'string' && currentUser.libraryName.trim()
    ? currentUser.libraryName.trim()
    : (selectedBranch?.name?.trim() || 'Library');

  return {
    templates,
    allTemplates,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage,
    isSaving,
    scopeKey,
    branchId: scope.branchId ?? undefined,
    libraryName,
    refetch: () => query.refetch(),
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
  } as const;
}
