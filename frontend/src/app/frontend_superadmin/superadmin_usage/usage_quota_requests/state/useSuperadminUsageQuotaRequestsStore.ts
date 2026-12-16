// state/useSuperadminUsageQuotaRequestsStore.ts
import { create } from 'zustand';
import type {
  QuotaRequestResourceType,
  QuotaRequestStatus,
  QuotaUpgradeRequestRecord,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';

interface SuperadminUsageQuotaRequestsState {
  search: string;
  status: 'ALL' | QuotaRequestStatus;
  resourceType: 'ALL' | QuotaRequestResourceType;
  page: number;
  pageSize: number;
  selectedRequest: QuotaUpgradeRequestRecord | null;
  isApproveModalOpen: boolean;
  isRejectModalOpen: boolean;

  setSearch: (search: string) => void;
  setStatus: (status: 'ALL' | QuotaRequestStatus) => void;
  setResourceType: (type: 'ALL' | QuotaRequestResourceType) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  openApproveModal: (req: QuotaUpgradeRequestRecord) => void;
  closeApproveModal: () => void;
  openRejectModal: (req: QuotaUpgradeRequestRecord) => void;
  closeRejectModal: () => void;
  resetFilters: () => void;
}

export const useSuperadminUsageQuotaRequestsStore = create<SuperadminUsageQuotaRequestsState>((set) => ({
  search: '',
  status: 'ALL',
  resourceType: 'ALL',
  page: 0,
  pageSize: 10,
  selectedRequest: null,
  isApproveModalOpen: false,
  isRejectModalOpen: false,

  setSearch: (search) => set({ search, page: 0 }),
  setStatus: (status) => set({ status, page: 0 }),
  setResourceType: (resourceType) => set({ resourceType, page: 0 }),
  setPage: (page) => set({ page }),
  setPageSize: (pageSize) => set({ pageSize, page: 0 }),
  openApproveModal: (req) => set({ selectedRequest: req, isApproveModalOpen: true }),
  closeApproveModal: () => set({ selectedRequest: null, isApproveModalOpen: false }),
  openRejectModal: (req) => set({ selectedRequest: req, isRejectModalOpen: true }),
  closeRejectModal: () => set({ selectedRequest: null, isRejectModalOpen: false }),
  resetFilters: () => set({ search: '', status: 'ALL', resourceType: 'ALL', page: 0 }),
}));
