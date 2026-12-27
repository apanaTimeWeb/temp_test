'use client';

import { useMemo,useState } from 'react';
import type { ManagerMembersTimeHorizon } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryTimeHorizonBar';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { formatDirectoryLocalIsoDate } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';

export function useManagerMembersDirectoryTimeFilter(
  filteredMembers: ManagerMembersDirectoryRecord[],
  referenceDate?: Date,
  controlled?: {
    timeHorizon: ManagerMembersTimeHorizon;
    customStartDate: string;
    customEndDate: string;
  },
) {
  const [internalHorizon, setInternalHorizon] = useState<ManagerMembersTimeHorizon>('all');
  const [internalStart, setInternalStart] = useState('');
  const [internalEnd, setInternalEnd] = useState('');
  const timeHorizon = controlled?.timeHorizon ?? internalHorizon;
  const customStartDate = controlled?.customStartDate ?? internalStart;
  const customEndDate = controlled?.customEndDate ?? internalEnd;

  const timeFilteredMembers = useMemo(() => {
    if (timeHorizon === 'all') return filteredMembers;
    const now = referenceDate ?? new Date();
    const todayIso = formatDirectoryLocalIsoDate(now);
    return filteredMembers.filter((m) => {
      const recDate = new Date(m.joinDate);
      if (isNaN(recDate.getTime())) return true;
      if (timeHorizon === 'today') return formatDirectoryLocalIsoDate(recDate) === todayIso;
      if (timeHorizon === 'this_week') {
        const diffDays = (now.getTime() - recDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }
      if (timeHorizon === 'this_month') return recDate.getFullYear() === now.getFullYear() && recDate.getMonth() === now.getMonth();
      if (timeHorizon === 'custom') {
        const dateStr = formatDirectoryLocalIsoDate(recDate);
        if (customStartDate && dateStr < customStartDate) return false;
        if (customEndDate && dateStr > customEndDate) return false;
        return true;
      }
      return true;
    });
  }, [filteredMembers, timeHorizon, customStartDate, customEndDate, referenceDate]);

  const timeHorizonLabel = useMemo(() => {
    switch (timeHorizon) {
      case 'today': return 'Today';
      case 'this_week': return 'This Week';
      case 'this_month': return 'This Month';
      case 'custom': return customStartDate && customEndDate ? `${customStartDate} - ${customEndDate}` : 'Custom Range';
      default: return 'All Time';
    }
  }, [timeHorizon, customStartDate, customEndDate]);

  return {
    timeHorizon,
    setTimeHorizon: setInternalHorizon,
    customStartDate,
    setCustomStartDate: setInternalStart,
    customEndDate,
    setCustomEndDate: setInternalEnd,
    timeFilteredMembers,
    timeHorizonLabel,
  };
}

