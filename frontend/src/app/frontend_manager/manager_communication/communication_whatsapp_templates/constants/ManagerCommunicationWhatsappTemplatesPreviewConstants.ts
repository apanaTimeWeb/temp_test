import type { StudentSampleProfile } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { getCurrentUser } from '@/lib/auth';

const formatInrSample = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

/** Resolves the signed-in manager's real library/branch name without fabricated fallback text. */
export function resolvePreviewLibraryName(): string {
  const user = getCurrentUser('manager');
  const lib = typeof user?.libraryName === 'string' ? user.libraryName.trim() : '';
  const br = typeof user?.branchName === 'string' ? user.branchName.trim() : '';
  return lib || br || '—';
}

export const PREVIEW_SAMPLE_AMOUNT = formatInrSample(1000);
export const CUSTOM_AMOUNT_PLACEHOLDER = `e.g. ${formatInrSample(1200)}`;

export function buildDefaultSampleProfiles(libraryLabel?: string): StudentSampleProfile[] {
  const resolvedLibrary = libraryLabel?.trim() || resolvePreviewLibraryName();
  return [
    {
      id: 'sample_a',
      label: 'Sample Student A',
      badge: 'General Member',
      name: 'Sample Student A',
      amount: formatInrSample(1000),
      duedate: 'DD-MMM-YYYY',
      planname: 'Monthly Plan',
      libraryname: resolvedLibrary,
      phone: '[Sample Mobile]',
      seat: 'Seat A-01',
    },
    {
      id: 'sample_b',
      label: 'Sample Student B',
      badge: 'Renewal / Full Day',
      name: 'Sample Student B',
      amount: formatInrSample(1500),
      duedate: 'DD-MMM-YYYY',
      planname: 'Full Day Plan',
      libraryname: resolvedLibrary,
      phone: '[Sample Mobile]',
      seat: 'Cabin B-02',
    },
    {
      id: 'sample_c',
      label: 'Sample Student C',
      badge: 'Quarterly Plan',
      name: 'Sample Student C',
      amount: formatInrSample(2400),
      duedate: 'DD-MMM-YYYY',
      planname: 'Quarterly Plan',
      libraryname: resolvedLibrary,
      phone: '[Sample Mobile]',
      seat: 'Seat C-03',
    },
  ];
}

export const DEFAULT_SAMPLE_PROFILES: StudentSampleProfile[] = buildDefaultSampleProfiles('—');

export const createDefaultCustomProfile = (libraryLabel?: string): StudentSampleProfile => ({
  id: 'custom',
  label: 'Custom Student',
  badge: 'Custom Persona',
  name: 'Sample Student',
  amount: formatInrSample(1200),
  duedate: 'DD-MMM-YYYY',
  planname: 'Morning Shift',
  libraryname: libraryLabel?.trim() || resolvePreviewLibraryName(),
  phone: '[Sample Mobile]',
  seat: 'Seat S-01',
});

export const KNOWN_VARIABLE_ALIASES: Record<string, string> = {
  '{student_name}': '{name}',
  '{student}': '{name}',
  '{studentname}': '{name}',
  '{name_of_student}': '{name}',
  '{fee}': '{amount}',
  '{fee_amount}': '{amount}',
  '{fees}': '{amount}',
  '{due_date}': '{duedate}',
  '{date}': '{duedate}',
  '{expiry_date}': '{duedate}',
  '{valid_till}': '{duedate}',
  '{plan}': '{planname}',
  '{membership_plan}': '{planname}',
  '{branch}': '{libraryname}',
  '{branch_name}': '{libraryname}',
  '{library}': '{libraryname}',
  '{mobile}': '{phone}',
  '{contact}': '{phone}',
  '{phone_number}': '{phone}',
  '{seat_no}': '{seat}',
  '{seat_number}': '{seat}',
  '{cabin}': '{seat}',
};

export const STANDARD_VARIABLES = [
  '{name}',
  '{amount}',
  '{duedate}',
  '{planname}',
  '{libraryname}',
  '{phone}',
  '{seat}',
] as const;
