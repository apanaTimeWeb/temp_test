// RESPONSIBILITY: Pure mapping helpers for branches_overview libraries, payloads, and audit entries.
import type {
  BranchAuditLog,
  SuperadminBranchRecord,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

export function mapLibraryLookupRows(items: unknown[]): SuperadminLibraryOption[] {
  return items
    .map((raw) => {
      const lib = (raw ?? {}) as Record<string, unknown>;
      return {
        id: String(lib.id ?? ''),
        name: String(lib.name ?? lib.libraryName ?? 'Library'),
        plan: String(lib.plan ?? 'Pro'),
        maxBranchesAllowed: Number(lib.maxBranchesAllowed ?? lib.maxBranches ?? 10),
        currentBranchCount: Number(lib.branches ?? lib.currentBranchCount ?? 0),
      };
    })
    .filter((l) => Boolean(l.id));
}

export function buildBranchUpdatePayload(updates: Partial<SuperadminBranchRecord>) {
  return {
    ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
    ...(updates.city !== undefined && updates.city.trim() ? { city: updates.city.trim() } : {}),
    ...(updates.state !== undefined && updates.state.trim() ? { state: updates.state.trim() } : {}),
    ...(updates.address !== undefined && updates.address.trim() ? { address: updates.address.trim() } : {}),
    ...(updates.pinCode !== undefined && updates.pinCode.trim() ? { pinCode: updates.pinCode.trim() } : {}),
    ...(updates.phone !== undefined && updates.phone.trim() ? { phone: updates.phone.trim() } : {}),
    ...(updates.email !== undefined && updates.email.trim() ? { email: updates.email.trim() } : {}),
    ...(updates.capacity !== undefined ? { capacity: Number(updates.capacity) } : {}),
    ...(updates.workingHours !== undefined ? { workingHours: updates.workingHours } : {}),
    ...(updates.weeklyHolidays !== undefined ? { weeklyHolidays: updates.weeklyHolidays } : {}),
    ...(updates.allowedModules !== undefined ? { allowedModules: updates.allowedModules } : {}),
  };
}

export function buildLocalAuditEntry(log: Omit<BranchAuditLog, 'id' | 'timestamp'>): BranchAuditLog {
  return {
    ...log,
    id: `log-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
}
