'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 complaints & members -> communication_complaints.api -> backend.

import {
  createManagerComplaint,
  fetchManagerComplaintMembers,
  fetchManagerCommunicationComplaints,
  updateManagerComplaintStatus,
  type CreateManagerComplaintPayload,
} from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { MANAGER_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.query_keys';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

export interface ComplaintMemberOption {
  id: string;
  memberUuid?: string;
  name: string;
  seat?: string;
  shift?: string;
  status: string;
  phone?: string;
}

export function useManagerCommunicationComplaints(libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.list(libraryId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: fetchManagerCommunicationComplaints,
  });

  return {
    ...query,
    complaints: query.data ?? [],
  };
}

export function useManagerComplaintStatusMutation() {
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<{ id: string; key: string } | null>(null);

  return useMutation({
    mutationFn: (params: { complaintId: string; status: string; resolvedNote?: string }) => {
      if (!statusKeyRef.current || statusKeyRef.current.id !== params.complaintId) {
        statusKeyRef.current = { id: params.complaintId, key: createIdempotencyKey() };
      }
      return updateManagerComplaintStatus(
        params.complaintId,
        { status: params.status, resolvedNote: params.resolvedNote },
        statusKeyRef.current.key,
      );
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update complaint status', {
        id: 'manager-complaints-status-error',
      });
    },
  });
}

export function useManagerCreateComplaintMutation() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);

  return useMutation({
    mutationFn: (body: CreateManagerComplaintPayload) => {
      if (!createKeyRef.current) {
        createKeyRef.current = createIdempotencyKey();
      }
      return createManagerComplaint(body, createKeyRef.current);
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to create complaint', {
        id: 'manager-complaints-create-error',
      });
    },
  });
}

export function useManagerComplaintMembersOptions(isOpen: boolean, libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_COMMUNICATION_QUERY_KEYS.members(libraryId),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async (): Promise<ComplaintMemberOption[]> => {
      const res = await fetchManagerComplaintMembers();
      if (!res.success || !res.data) {
        const msg = res.message || 'Failed to load members.';
        toast.error(msg, { id: 'manager-complaints-members-error' });
        throw new Error(msg);
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows.map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          id: String(r.memberCode ?? r.id ?? ''),
          memberUuid: typeof r.id === 'string' ? r.id : undefined,
          name: String(r.name ?? 'Member'),
          seat: typeof r.seatCode === 'string' ? r.seatCode : typeof r.seat === 'string' ? r.seat : undefined,
          shift: typeof r.shiftName === 'string' ? r.shiftName : typeof r.shift === 'string' ? r.shift : undefined,
          status: String(r.status ?? 'Active'),
          phone: typeof r.phone === 'string' ? r.phone : undefined,
        };
      });
    },
  });

  return query.data ?? [];
}
