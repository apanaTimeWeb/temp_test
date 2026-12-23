'use client';
// RESPONSIBILITY: Fetch audited organization contact metadata for libraries_overview panel without polluting directory list rows.
// FLOW: SuperadminLibrariesOverviewPanel -> useSuperadminLibrariesOverviewPanelOrg -> fetchLibraryOrganization -> merged org overlay
import { useEffect, useState } from 'react';
import { fetchLibraryOrganization } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

const toStr = (v: unknown): string => (typeof v === 'string' ? v : '');
const toNullableStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);

export function useSuperadminLibrariesOverviewPanelOrg(libraryId: string) {
  const [orgLoading, setOrgLoading] = useState(false);
  const [orgError, setOrgError] = useState('');
  const [orgOverlay, setOrgOverlay] = useState<Partial<SuperadminLibrariesLibrary> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setOrgOverlay(null);
    setOrgError('');
    setOrgLoading(true);
    void fetchLibraryOrganization(libraryId)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data && typeof res.data === 'object') {
          const d = res.data as Record<string, unknown>;
          setOrgOverlay({
            ...(d.owner !== undefined ? { owner: toStr(d.owner) } : {}),
            ...(d.email !== undefined ? { email: toStr(d.email) } : {}),
            ...(d.phone !== undefined ? { phone: toStr(d.phone) } : {}),
            ...(d.gstNumber !== undefined ? { gstNumber: toStr(d.gstNumber) } : {}),
            ...(d.legalBusinessName !== undefined ? { legalBusinessName: toNullableStr(d.legalBusinessName) } : {}),
            ...(d.address !== undefined ? { address: toNullableStr(d.address) } : {}),
            ...(d.state !== undefined ? { state: toNullableStr(d.state) } : {}),
            ...(d.postalCode !== undefined ? { postalCode: toNullableStr(d.postalCode) } : {}),
            ...(d.countryCode !== undefined ? { countryCode: toNullableStr(d.countryCode) } : {}),
            ...(d.timezone !== undefined ? { timezone: toNullableStr(d.timezone) } : {}),
            ...(d.websiteUrl !== undefined ? { websiteUrl: toNullableStr(d.websiteUrl) } : {}),
          });
        } else if (!res.success) {
          const tag = [typeof res.statusCode === 'number' ? String(res.statusCode) : '', typeof res.errorCode === 'string' ? res.errorCode : ''].filter(Boolean).join(' · ');
          setOrgError(tag ? `Could not load contact details (${tag}).` : 'Could not load contact details from server.');
        }
      })
      .catch(() => {
        if (!cancelled) setOrgError('Could not load contact details from server.');
      })
      .finally(() => {
        if (!cancelled) setOrgLoading(false);
      });
    return () => { cancelled = true; };
  }, [libraryId]);

  return { orgLoading, orgError, orgOverlay, setOrgOverlay };
}
