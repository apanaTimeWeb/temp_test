'use client';

import { useCallback,useMemo,useState } from 'react';
import { toast } from 'sonner';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { normalizeDirectoryWhatsAppPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMoneyAndPhone';

export function useManagerMembersDirectoryBulkWhatsApp(
  allMembers: ManagerMembersDirectoryRecord[],
  paginatedMembers: ManagerMembersDirectoryRecord[],
  filteredMembers: ManagerMembersDirectoryRecord[]
) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const selectedMembers = useMemo(
    () => allMembers.filter((m) => selectedIds.includes(m.id)),
    [allMembers, selectedIds]
  );

  const toggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const toggleSelectAll = useCallback(() => {
    const pageIds = paginatedMembers.map((m) => m.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }, [paginatedMembers, selectedIds]);

  const selectAllFiltered = useCallback(() => {
    setSelectedIds(filteredMembers.map((m) => m.id));
  }, [filteredMembers]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const quickWhatsApp = useCallback((member: ManagerMembersDirectoryRecord) => {
    const targetPhone = normalizeDirectoryWhatsAppPhone(member.phone);
    if (!targetPhone) {
      toast.error(`Valid phone number missing for ${member.name}.`, { id: `members-directory-wa-invalid-${member.id}` });
      return;
    }
    const text = encodeURIComponent(
      `Hello ${member.name}, this is Central Library Management regarding your membership (${member.id} • ${member.type} Plan). How may we assist you today? — Central Library Administration`
    );
    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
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

