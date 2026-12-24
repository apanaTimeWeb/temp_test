'use client';
// RESPONSIBILITY: Session-scoped TanStack Query lookup hooks for support ticket library & agent comboboxes.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import {
  fetchSupportTicketAgents,
  fetchSupportTicketLibraries,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';
import { SUPERADMIN_SUPPORT_TICKETS_ASSIGNEE_OPTIONS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import { readSupportTicketsScope } from '@/app/frontend_superadmin/superadmin_support/support_tickets/utils/SuperadminSupportTicketsScope';

export function useSuperadminSupportTicketAgents(currentAssignee: string) {
  const scope = useMemo(() => readSupportTicketsScope(), []);
  const agentsQuery = useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedAgents(scope),
    queryFn: () => fetchSupportTicketAgents(),
    staleTime: 60_000,
  });

  const assigneeOptions = useMemo<ComboboxOption[]>(() => {
    const items: ComboboxOption[] = SUPERADMIN_SUPPORT_TICKETS_ASSIGNEE_OPTIONS.map((option) => ({
      value: option,
      label: option,
    }));
    const seen = new Set(items.map((o) => o.value));
    for (const agent of agentsQuery.data ?? []) {
      const val = agent.displayName.trim();
      if (val && !seen.has(val)) {
        seen.add(val);
        items.push({ value: val, label: val, subLabel: agent.roleName });
      }
    }
    if (currentAssignee.trim() && !seen.has(currentAssignee.trim())) {
      items.push({ value: currentAssignee.trim(), label: currentAssignee.trim(), subLabel: 'Assigned' });
    }
    return items;
  }, [agentsQuery.data, currentAssignee]);

  return { assigneeOptions, agents: agentsQuery.data ?? [], isLoading: agentsQuery.isLoading };
}

export function useSuperadminSupportTicketLibraries() {
  const scope = useMemo(() => readSupportTicketsScope(), []);
  return useQuery({
    queryKey: SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedLibraries(scope),
    queryFn: () => fetchSupportTicketLibraries(),
    staleTime: 60_000,
  });
}
