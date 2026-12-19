export interface AdminBranchItem {
  id: string;
  libraryId?: string;
  name: string;
  code: string;
  city?: string;
  status: 'Active' | 'Suspended';
  isMain?: boolean;
}

export const ALL_BRANCHES_ID = 'all';

