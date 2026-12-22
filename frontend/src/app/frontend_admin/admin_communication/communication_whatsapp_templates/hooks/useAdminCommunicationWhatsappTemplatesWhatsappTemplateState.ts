'use client';
// RESPONSIBILITY: Query state and UI selections for communication_whatsapp_templates.
// DATA FLOW: communication_whatsapp_templates route/container -> this hook -> TanStack Query -> API -> backend controller.

import { fetchAdminWhatsappTemplates } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.api';
import {
  adminCommunicationWhatsappTemplatesQueryKeys,
  buildWhatsappTemplatesScopeKey,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/api/admin_communication_whatsapp_templates.query_keys';
import { useAdminCommunicationWhatsappTemplatesMutations } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/hooks/useAdminCommunicationWhatsappTemplatesMutations';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { resolveAdminCommunicationWhatsappTemplatesErrorMessage } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/resolveAdminCommunicationWhatsappTemplatesErrorMessage';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function useAdminCommunicationWhatsappTemplateState(filters?: {
  category?: string;
  search?: string;
}) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const { selectedBranch } = useAdminBranch();
  const branchInfo = selectedBranch as { id?: string; libraryId?: string } | null;
  const currentUser = getCurrentUser('admin');
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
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

  const [activeId, setActiveId] = useState('welcome');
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

  const query = useQuery({
    queryKey: adminCommunicationWhatsappTemplatesQueryKeys.list(scope, filters),
    queryFn: () =>
      fetchAdminWhatsappTemplates({
        category: filters?.category,
        search: filters?.search,
      }),
    placeholderData: (previousData) => (prevScopeRef.current === scopeKey ? previousData : undefined),
  });

  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const templates = useMemo(() => query.data ?? [], [query.data]);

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

  return {
    templates,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage,
    isSaving,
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
