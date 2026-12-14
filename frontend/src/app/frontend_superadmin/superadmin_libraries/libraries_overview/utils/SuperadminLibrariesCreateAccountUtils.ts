// RESPONSIBILITY: Helper utilities for Library Provisioning payload generation.
import type {
  LibraryOrganizationDetails,
  LibraryMainAdminAccount,
  LibraryBranchCreationItem,
  LibraryProvisioningResult,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

export function generateProvisioningPayload(
  org: LibraryOrganizationDetails,
  admin: LibraryMainAdminAccount,
  branches: LibraryBranchCreationItem[]
): { result: LibraryProvisioningResult; newLib: SuperadminLibrariesLibrary } {
  const tokenEntropy =
    typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}`;
  const generatedTenantId = `TENANT-${org.libraryCode.toUpperCase()}-${tokenEntropy.slice(0, 4).toUpperCase()}`;
  const generatedToken = `inv_${tokenEntropy.slice(0, 16)}_${Date.now()}`;
  const inviteUrl = `https://platform.smartlibrary.in/admin/invite?token=${generatedToken}&tenant=${generatedTenantId}`;

  const result: LibraryProvisioningResult = {
    tenantId: generatedTenantId,
    libraryCode: org.libraryCode,
    adminEmail: admin.adminEmail,
    invitationUrl: inviteUrl,
    invitationToken: generatedToken,
    provisionedAt: new Date().toLocaleString(),
    branchesCreatedCount: branches.length,
    status: 'activation_pending',
  };

  const newLib: SuperadminLibrariesLibrary = {
    id: generatedTenantId,
    name: org.libraryName,
    location: `${org.city}, ${org.state}`,
    owner: org.ownerName || admin.adminName,
    email: org.emailAddress || admin.adminEmail,
    phone: org.contactNumber || admin.mobileNumber,
    gstNumber: org.legalBusinessName ? '27AABCU9603R1ZM' : 'N/A',
    nextRenewal: '2027-11-20',
    branches: branches.length,
    students: branches.length * 100,
    revenue: 14999,
    status: org.status === 'Active' ? 'Active' : 'Maintenance',
    plan: 'Enterprise',
    joinedAt: 'Just now',
    adminPanelEnabled: true,
    branchList: branches.map((b) => ({
      id: b.id,
      name: b.branchName,
      code: b.branchCode || 'BR-01',
      city: org.city,
      address: b.branchAddress || `${org.city}, ${org.state}`,
      seats: 100,
      shifts: 3,
      managerName: b.branchManager || admin.adminName,
      managerPhone: b.contactNumber || admin.mobileNumber,
      managerEmail: b.branchEmail || admin.adminEmail,
      status: b.status === 'Active' ? 'Active' : 'Maintenance',
    })),
    managerModules: branches[0]?.allowedModules || {},
  };

  return { result, newLib };
}
