// RESPONSIBILITY: Pure DTO normalization and mutation payload builders for libraries_overview (Strict WET).
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

export const readLibraryRevision = (lib?: SuperadminLibrariesLibrary): number | undefined => {
  const rev = lib && (lib as unknown as { revision?: unknown }).revision;
  return typeof rev === 'number' ? rev : undefined;
};

export function normalizeDirectoryRow(raw: Record<string, unknown>): SuperadminLibrariesLibrary {
  const upperStatus = String(raw.status ?? '').trim().toUpperCase();
  const status: SuperadminLibrariesLibrary['status'] =
    upperStatus === 'ACTIVE' || upperStatus === 'TRIAL' ? 'Active' : 'Maintenance';
  const rawPlan = raw.plan;
  const rawPlanStr = (
    rawPlan && typeof rawPlan === 'object'
      ? String((rawPlan as { tier?: unknown; name?: unknown }).tier ?? (rawPlan as { name?: unknown }).name ?? '')
      : String(rawPlan ?? '')
  ).toUpperCase();
  const plan: SuperadminLibrariesLibrary['plan'] = rawPlanStr.includes('ENTERPRISE')
    ? 'Enterprise'
    : rawPlanStr.includes('PRO')
      ? 'Pro'
      : 'Starter';
  return {
    ...(raw as unknown as SuperadminLibrariesLibrary),
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    location: String(raw.location ?? raw.city ?? ''),
    owner: String(raw.owner ?? raw.code ?? '—'),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    gstNumber: String(raw.gstNumber ?? 'N/A'),
    plan,
    status,
    branches: Number(raw.branches ?? 0),
    students: Number(raw.students ?? 0),
    revenue: Number(raw.revenue ?? 0),
    joinedAt: String(raw.joinedAt ?? ''),
    nextRenewal: String(raw.nextRenewal ?? ''),
  };
}

export function buildCreateLibraryPayload(input: { code: string; name: string; city: string }) {
  const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const name = input.name.trim().slice(0, 120);
  const city = input.city.trim().slice(0, 120);
  if (!code) throw new Error('Library code is required');
  if (name.length < 2) throw new Error('Library name must be at least 2 characters');
  if (city.length < 2) throw new Error('City / location must be at least 2 characters');
  return { code, name, city };
}

export function buildReplaceLibraryPayload(library: SuperadminLibrariesLibrary, updates: Partial<SuperadminLibrariesLibrary>) {
  const rec = updates as Record<string, unknown>;
  const libRec = library as unknown as Record<string, unknown>;
  const code = String(rec.code ?? libRec.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const city = String(rec.city ?? libRec.city ?? library.location ?? '').trim();
  if (!code) throw new Error('Library code is required');
  if (city.length < 2) throw new Error('City / location is required');
  return { code, name: String(updates.name ?? library.name).trim(), city };
}
