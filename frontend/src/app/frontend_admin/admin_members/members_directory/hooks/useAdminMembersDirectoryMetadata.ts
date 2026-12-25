'use client';
// DATA FLOW: metadata & renewal-reminder endpoints -> useAdminMembersDirectoryMetadata -> useAdminMembersDirectoryDerived.

import { ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS, buildMembersScopeKey, type AdminMembersDirectoryQueryScope } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory.query_keys';
import {
  createAdminMemberMetadataOption, deleteAdminMemberMetadataOption, fetchAdminMemberMetadataOptions,
  fetchAdminMemberRenewalReminders, recordAdminMemberRenewalReminder,
  type AdminMemberMetadataOptionDto, type AdminMemberMetadataOptionKind, type AdminMemberRenewalReminderChannel, type AdminMemberRenewalReminderDto,
} from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_metadata.api';
import type { AdminMembersCategory, AdminMembersDepartment } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { resolveAdminMembersDirectoryErrorMessage } from '@/app/frontend_admin/admin_members/members_directory/utils/resolveAdminMembersDirectoryErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { toast } from '@/lib/toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
export function useAdminMembersDirectoryMetadata(scope?: AdminMembersDirectoryQueryScope, isSameScope = true) {
  const t = useTranslations('ADMIN_MEMBERS');
  const queryClient = useQueryClient();
  const scopeKey = buildMembersScopeKey(scope);
  const metadataKey = useMemo(() => ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.metadataOptions(scope), [scope]);
  const remindersKey = useMemo(() => ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.renewalReminders(scope), [scope]);
  const [pendingCategories, setPendingCategories] = useState<readonly AdminMembersCategory[]>([]);
  const [pendingDepartments, setPendingDepartments] = useState<readonly AdminMembersDepartment[]>([]);
  const [pendingReminders, setPendingReminders] = useState<ReadonlySet<string>>(() => new Set());
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(() => new Set());
  const deptHeadsRef = useRef<Map<string, string>>(new Map());
  const intentKeysRef = useRef<Map<string, string>>(new Map());
  const prevScopeRef = useRef(scopeKey);
  useEffect(() => {
    if (prevScopeRef.current === scopeKey) return;
    prevScopeRef.current = scopeKey;
    setPendingCategories([]); setPendingDepartments([]); setPendingReminders(new Set()); setRemovedIds(new Set());
    deptHeadsRef.current.clear(); intentKeysRef.current.clear();
  }, [scopeKey]);
  const metadataQuery = useQuery({ queryKey: metadataKey, queryFn: () => fetchAdminMemberMetadataOptions(), staleTime: 60_000, placeholderData: (p) => (isSameScope ? p : undefined) });
  const remindersQuery = useQuery({ queryKey: remindersKey, queryFn: () => fetchAdminMemberRenewalReminders(), staleTime: 30_000, placeholderData: (p) => (isSameScope ? p : undefined) });
  const getIntentKey = (sig: string) => intentKeysRef.current.get(sig) ?? (() => { const k = createIdempotencyKey(); intentKeysRef.current.set(sig, k); return k; })();
  const errMsg = useCallback((err: unknown, key: string) => resolveAdminMembersDirectoryErrorMessage(err, (k) => t(k), key), [t]);
  const optionIdByKey = useMemo(() => new Map((metadataQuery.data ?? []).map((r) => [`${r.kind}:${r.value.toLowerCase()}`, r.id])), [metadataQuery.data]);
  const customCategories = useMemo<readonly AdminMembersCategory[]>(() => {
    const base = (metadataQuery.data ?? []).filter((r) => r.kind === 'CATEGORY' && !removedIds.has(r.id)).map((r): AdminMembersCategory => ({ name: r.value, members: 0, color: 'primary' }));
    const seen = new Set(base.map((c) => c.name.toLowerCase()));
    return [...base, ...pendingCategories.filter((c) => !seen.has(c.name.toLowerCase()))];
  }, [metadataQuery.data, pendingCategories, removedIds]);
  const customDepartments = useMemo<readonly AdminMembersDepartment[]>(() => {
    const base = (metadataQuery.data ?? []).filter((r) => r.kind === 'DEPARTMENT' && !removedIds.has(r.id)).map((r): AdminMembersDepartment => ({ name: r.value, head: deptHeadsRef.current.get(r.value.toLowerCase()) ?? displayValue(null), members: 0 }));
    const seen = new Set(base.map((d) => d.name.toLowerCase()));
    return [...base, ...pendingDepartments.filter((d) => !seen.has(d.name.toLowerCase()))];
  }, [metadataQuery.data, pendingDepartments, removedIds]);
  const remindedMembers = useMemo<ReadonlySet<string>>(() => {
    const next = new Set(pendingReminders);
    for (const r of remindersQuery.data ?? []) { if (r.memberId) next.add(r.memberId); }
    return next;
  }, [remindersQuery.data, pendingReminders]);
  const clearPendingOption = (kind: AdminMemberMetadataOptionKind, lower: string) => {
    if (kind === 'CATEGORY') setPendingCategories((p) => p.filter((c) => c.name.toLowerCase() !== lower));
    else setPendingDepartments((p) => p.filter((d) => d.name.toLowerCase() !== lower));
  };
  const persistOption = useCallback((kind: AdminMemberMetadataOptionKind, value: string, head?: string) => {
    const lower = value.toLowerCase();
    const sig = `${kind}:${lower}`;
    if (kind === 'CATEGORY') setPendingCategories((p) => [...p, { name: value, members: 0, color: 'primary' }]);
    else { if (head) deptHeadsRef.current.set(lower, head); setPendingDepartments((p) => [...p, { name: value, head: head ?? displayValue(null), members: 0 }]); }
    void createAdminMemberMetadataOption({ kind, value }, getIntentKey(sig)).then((created) => {
      if (!created) return;
      intentKeysRef.current.delete(sig);
      queryClient.setQueryData<AdminMemberMetadataOptionDto[]>(metadataKey, (prev) => prev?.some((r) => r.id === created.id) ? prev : [...(prev ?? []), created]);
      clearPendingOption(kind, lower);
      void queryClient.invalidateQueries({ queryKey: metadataKey });
    }).catch((err: unknown) => {
      if (kind === 'DEPARTMENT') deptHeadsRef.current.delete(lower);
      clearPendingOption(kind, lower);
      toast.error(errMsg(err, kind === 'CATEGORY' ? 'CATEGORY_CREATE_FAILED' : 'DEPARTMENT_CREATE_FAILED'), { id: `admin-members-${kind.toLowerCase()}-save-error` });
    });
  }, [errMsg, metadataKey, queryClient]);
  const deleteMetadataOption = useCallback((kind: AdminMemberMetadataOptionKind, value: string) => {
    const lower = value.toLowerCase();
    const id = optionIdByKey.get(`${kind}:${lower}`);
    if (!id) { if (kind === 'DEPARTMENT') deptHeadsRef.current.delete(lower); clearPendingOption(kind, lower); return; }
    const sig = `DEL:${id}`;
    setRemovedIds((p) => new Set(p).add(id));
    void deleteAdminMemberMetadataOption(id, getIntentKey(sig)).then((ok) => {
      if (!ok) return;
      intentKeysRef.current.delete(sig);
      queryClient.setQueryData<AdminMemberMetadataOptionDto[]>(metadataKey, (prev) => (prev ?? []).filter((r) => r.id !== id));
      setRemovedIds((p) => { const n = new Set(p); n.delete(id); return n; });
      void queryClient.invalidateQueries({ queryKey: metadataKey });
    }).catch((err: unknown) => {
      setRemovedIds((p) => { const n = new Set(p); n.delete(id); return n; });
      toast.error(errMsg(err, 'METADATA_OPTION_DELETE_FAILED'), { id: 'admin-members-metadata-delete-error' });
    });
  }, [errMsg, metadataKey, optionIdByKey, queryClient]);
  const persistRenewalReminder = useCallback((memberId: string, channel: AdminMemberRenewalReminderChannel) => {
    const sig = `REM:${memberId}`;
    setPendingReminders((p) => new Set(p).add(memberId));
    void recordAdminMemberRenewalReminder(memberId, { channel }, getIntentKey(sig)).then((created) => {
      if (!created) return;
      intentKeysRef.current.delete(sig);
      queryClient.setQueryData<AdminMemberRenewalReminderDto[]>(remindersKey, (prev) => prev?.some((r) => r.memberId === memberId) ? prev : [...(prev ?? []), created]);
      setPendingReminders((p) => { const n = new Set(p); n.delete(memberId); return n; });
      void queryClient.invalidateQueries({ queryKey: remindersKey });
    }).catch((err: unknown) => {
      setPendingReminders((p) => { const n = new Set(p); n.delete(memberId); return n; });
      toast.error(errMsg(err, 'RENEWAL_REMINDER_FAILED'), { id: 'admin-members-renewal-reminder-error' });
    });
  }, [errMsg, queryClient, remindersKey]);
  return { customCategories, customDepartments, remindedMembers, persistOption, deleteMetadataOption, persistRenewalReminder };
}
