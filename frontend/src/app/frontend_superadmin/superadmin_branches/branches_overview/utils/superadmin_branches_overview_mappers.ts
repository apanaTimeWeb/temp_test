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
      const tierRaw = String(lib.planTier ?? '').trim();
      const planTier: SuperadminLibraryOption['planTier'] =
        tierRaw === 'Enterprise' || tierRaw === 'Professional' || tierRaw === 'Starter' || tierRaw === 'Custom'
          ? tierRaw
          : undefined;
      return {
        id: String(lib.id ?? ''),
        name: String(lib.name ?? lib.libraryName ?? 'Library'),
        plan: String(lib.plan ?? 'STARTER'),
        ...(typeof lib.planName === 'string' ? { planName: lib.planName } : {}),
        ...(planTier ? { planTier } : {}),
        ...(typeof lib.planActive === 'boolean' ? { planActive: lib.planActive } : {}),
        ...(typeof lib.subscriptionStatus === 'string' ? { subscriptionStatus: lib.subscriptionStatus } : {}),
        maxBranchesAllowed: Number(lib.maxBranchesAllowed ?? lib.maxBranches ?? 999999),
        ...(lib.branchLimit === null || typeof lib.branchLimit === 'number' ? { branchLimit: lib.branchLimit } : {}),
        ...(lib.seatLimit === null || typeof lib.seatLimit === 'number' ? { seatLimit: lib.seatLimit } : {}),
        ...(lib.lockerLimit === null || typeof lib.lockerLimit === 'number' ? { lockerLimit: lib.lockerLimit } : {}),
        currentBranchCount: Number(lib.branches ?? lib.currentBranchCount ?? 0),
        ...(typeof lib.usedSeats === 'number' ? { usedSeats: lib.usedSeats } : {}),
        ...(typeof lib.usedLockers === 'number' ? { usedLockers: lib.usedLockers } : {}),
        ...(lib.adminModules && typeof lib.adminModules === 'object' ? { adminModules: lib.adminModules as SuperadminLibraryOption['adminModules'] } : {}),
        ...(lib.managerModules && typeof lib.managerModules === 'object' ? { managerModules: lib.managerModules as SuperadminLibraryOption['managerModules'] } : {}),
      };
    })
    .filter((l) => Boolean(l.id));
}

export function buildBranchUpdatePayload(updates: Partial<SuperadminBranchRecord> & { expectedRevision?: number }) {
  return {
    ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
    ...(updates.city !== undefined && updates.city.trim() ? { city: updates.city.trim() } : {}),
    ...(updates.state !== undefined && updates.state.trim() ? { state: updates.state.trim() } : {}),
    ...(updates.address !== undefined ? { address: updates.address.trim() || null } : {}),
    ...(updates.pinCode !== undefined ? { pinCode: updates.pinCode.trim() || null } : {}),
    ...(updates.phone !== undefined ? { phone: updates.phone.trim() || null } : {}),
    ...(updates.email !== undefined ? { email: updates.email.trim() || null } : {}),
    ...(updates.capacity !== undefined ? { capacity: Number(updates.capacity) } : {}),
    ...(updates.workingHours !== undefined ? { workingHours: updates.workingHours } : {}),
    ...(updates.weeklyHolidays !== undefined ? { weeklyHolidays: updates.weeklyHolidays } : {}),
    ...(updates.allowedModules !== undefined ? { allowedModules: updates.allowedModules } : {}),
    ...(typeof updates.expectedRevision === 'number' && Number.isInteger(updates.expectedRevision)
      ? { expectedRevision: updates.expectedRevision }
      : {}),
  };
}

export function normalizeBranchRecord(raw: unknown): SuperadminBranchRecord {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const duesMinorStr = r.memberDuesMinor !== undefined && r.memberDuesMinor !== null ? String(r.memberDuesMinor) : '0';
  const duesMinorNum = Number(duesMinorStr);
  const memberDues =
    typeof r.memberDues === 'number' && Number.isFinite(r.memberDues)
      ? r.memberDues
      : Number.isFinite(duesMinorNum)
        ? Math.round(duesMinorNum) / 100
        : 0;
  return {
    ...(r as unknown as SuperadminBranchRecord),
    capacity: Number(r.capacity ?? 0) || 0,
    configuredSeats: Number(r.configuredSeats ?? 0) || 0,
    activeMembers: Number(r.activeMembers ?? 0) || 0,
    physicalBooks: Number(r.physicalBooks ?? 0) || 0,
    outstandingBooks: Number(r.outstandingBooks ?? 0) || 0,
    memberDuesMinor: duesMinorStr,
    memberDues,
    cashBalance: Number(r.cashBalance ?? 0) || 0,
    ...(typeof r.revision === 'number' && Number.isInteger(r.revision) ? { revision: r.revision } : {}),
    adminName: typeof r.adminName === 'string' ? r.adminName : '',
    adminEmail: typeof r.adminEmail === 'string' ? r.adminEmail : '',
  };
}

export function buildLocalAuditEntry(log: Omit<BranchAuditLog, 'id' | 'timestamp'>): BranchAuditLog {
  const now = new Date();
  return {
    ...log,
    id: `log-${globalThis.crypto?.randomUUID?.() ?? now.getTime()}`,
    timestamp: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
}

/** Masks all phone digits except the trailing 4 across spaces/hyphens (Rule 43). */
export function maskBranchPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const totalDigits = (phone.match(/\d/g) ?? []).length;
  if (totalDigits <= 4) return phone;
  let seen = 0;
  return phone.replace(/\d/g, (digit) => (++seen <= totalDigits - 4 ? '*' : digit));
}

/** Formats address parts without trailing commas or orphan hyphens when state/pin is absent. */
export function formatBranchAddress(
  address?: string | null,
  city?: string | null,
  state?: string | null,
  pinCode?: string | null,
): string {
  const locality = [address, city, state].map((v) => v?.trim() ?? '').filter(Boolean).join(', ');
  const pin = pinCode?.trim() ?? '';
  if (locality && pin) return `${locality} - ${pin}`;
  return locality || pin || '—';
}
