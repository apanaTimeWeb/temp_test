'use client';
// DATA FLOW: Feature-owned inputs/state -> hook result for its caller; no backend/API flow is inferred without source evidence.

import {
  fetchManagerComplaintMembers,
  fetchManagerCommunicationComplaints,
  updateManagerComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { MANAGER_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.query_keys';
import { MANAGER_COMPLAINTS_DEMO_MEMBERS } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.demo_data';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export interface ComplaintMemberOption {
  id: string;
  name: string;
  seat?: string;
  shift?: string;
  status: string;
  phone?: string;
}

export function useManagerCommunicationComplaints() {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.complaints,
    queryFn: fetchManagerCommunicationComplaints,
  });

  return {
    ...query,
    complaints: query.data ?? [],
  };
}

export function useManagerComplaintStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { complaintId: string; status: string; resolvedNote?: string }) =>
      updateManagerComplaintStatus(params.complaintId, { status: params.status, resolvedNote: params.resolvedNote }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.complaints });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update complaint status', {
        id: 'manager-complaints-status-error',
      });
    },
  });
}

export function useManagerComplaintMembersOptions(isOpen: boolean, isDemoMode: boolean) {
  const [liveMembers, setLiveMembers] = useState<ComplaintMemberOption[]>([]);

  useEffect(() => {
    if (!isOpen || isDemoMode) return;
    let active = true;
    void fetchManagerComplaintMembers()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load members.', { id: 'manager-complaints-members-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setLiveMembers(
          rows.map((raw) => {
            const r = raw as Record<string, unknown>;
            return {
              id: String(r.memberCode ?? r.id ?? ''),
              name: String(r.name ?? 'Member'),
              seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
              shift: typeof r.shiftName === 'string' ? r.shiftName : typeof r.shift === 'string' ? r.shift : undefined,
              status: String(r.status ?? 'Active'),
              phone: typeof r.phone === 'string' ? r.phone : undefined,
            };
          }),
        );
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load members.', {
            id: 'manager-complaints-members-error',
          });
        }
      });
    return () => { active = false; };
  }, [isOpen, isDemoMode]);

  return isDemoMode ? MANAGER_COMPLAINTS_DEMO_MEMBERS : liveMembers;
}
