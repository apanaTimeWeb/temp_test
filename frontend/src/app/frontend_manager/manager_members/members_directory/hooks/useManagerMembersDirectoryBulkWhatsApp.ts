'use client';

import { useCallback,useMemo,useState } from 'react';
import { toast } from '@/lib/toast';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { normalizeDirectoryWhatsAppPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMoneyAndPhone';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

export function useManagerMembersDirectoryBulkWhatsApp(
  allMembers: ManagerMembersDirectoryRecord[],
  paginatedMembers: ManagerMembersDirectoryRecord[],
  filteredMembers: ManagerMembersDirectoryRecord[]
) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedCache, setSelectedCache] = useState<Record<string, ManagerMembersDirectoryRecord>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);

  const selectedMembers = useMemo(
    () => selectedIds.map((id) => allMembers.find((m) => m.id === id) ?? selectedCache[id]).filter((m): m is ManagerMembersDirectoryRecord => Boolean(m)),
    [allMembers, selectedIds, selectedCache],
  );

  const toggleSelectOne = useCallback((id: string) => {
    const rec = allMembers.find((m) => m.id === id);
    if (rec) {
      setSelectedCache((prev) => ({ ...prev, [id]: rec }));
    }
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, [allMembers]);

  const toggleSelectAll = useCallback(() => {
    const pageIds = paginatedMembers.map((m) => m.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedCache((prev) => {
        const next = { ...prev };
        for (const m of paginatedMembers) next[m.id] = m;
        return next;
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }, [paginatedMembers, selectedIds]);

  const selectAllFiltered = useCallback(() => {
    setSelectedCache((prev) => {
      const next = { ...prev };
      for (const m of filteredMembers) next[m.id] = m;
      return next;
    });
    setSelectedIds(filteredMembers.map((m) => m.id));
  }, [filteredMembers]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectedCache({});
  }, []);

  const quickWhatsApp = useCallback((member: ManagerMembersDirectoryRecord) => {
    const targetPhone = normalizeDirectoryWhatsAppPhone(member.phone);
    if (!targetPhone) {
      toast.error(`Valid phone number missing for ${member.name}.`, { id: `members-directory-wa-invalid-${member.id}` });
      return;
    }
    const displayId = member.smartId?.trim() || member.id;
    const rawMessage = `Hello ${member.name}, this is our library management team regarding your membership (${displayId} • ${member.type} Plan). How may we assist you today?`;
    const text = encodeURIComponent(rawMessage);
    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'notice',
      memberId: member.id,
    });
  }, []);

  return {
    selectedIds,
    selectedMembers,
    isModalOpen,
    setIsModalOpen,
    toggleSelectOne,
    toggleSelectAll,
    selectAllFiltered,
    clearSelection,
    quickWhatsApp,
  };
}

