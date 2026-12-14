import type { StudentSampleProfile } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

const formatInrSample = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export const PREVIEW_SAMPLE_AMOUNT = formatInrSample(1000);
export const CUSTOM_AMOUNT_PLACEHOLDER = `e.g. ${formatInrSample(1200)}`;

export const DEFAULT_SAMPLE_PROFILES: StudentSampleProfile[] = [
  {
    id: 'rahul',
    label: 'Rahul Sharma',
    badge: 'General Member',
    name: 'Rahul Sharma',
    amount: formatInrSample(1000),
    duedate: '15-Apr-2026',
    planname: 'Monthly Morning Plan',
    libraryname: 'Central Study Hub - Branch 1',
    phone: '+91 98765 43210',
    seat: 'Seat S-03 (Hall A)',
  },
  {
    id: 'priya',
    label: 'Priya Patel',
    badge: 'Due Fees / 24x7',
    name: 'Priya Patel',
    amount: formatInrSample(1500),
    duedate: '10-May-2026',
    planname: 'Full Day 24x7 Reserve',
    libraryname: 'Central Study Hub - Branch 2',
    phone: '+91 98112 34567',
    seat: 'Cabin C-09 (Quiet Zone)',
  },
  {
    id: 'vikram',
    label: 'Vikramaditya C. Rao',
    badge: 'Quarterly VIP',
    name: 'Vikramaditya C. Rao',
    amount: formatInrSample(2400),
    duedate: '01-Jun-2026',
    planname: 'Quarterly Premium Plan',
    libraryname: 'Central Study Hub - Branch 1',
    phone: '+91 97654 32109',
    seat: 'Seat D-22 (AC Hall B)',
  },
];

export const createDefaultCustomProfile = (): StudentSampleProfile => ({
  id: 'custom',
  label: 'Custom Student',
  badge: 'Custom Persona',
  name: 'Rohit Verma',
  amount: formatInrSample(1200),
  duedate: '25-Apr-2026',
  planname: 'Morning Shift (6 AM - 2 PM)',
  libraryname: 'Central Study Hub - Branch 1',
  phone: '+91 99887 76655',
  seat: 'Seat S-14 (Hall A)',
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

export interface VariableDiagnostics {
  totalTokens: number;
  validTokens: string[];
  aliasTokens: { token: string; suggested: string }[];
  unknownTokens: string[];
  isAllValid: boolean;
}

export function analyzeVariables(body: string): VariableDiagnostics {
  const matches = body.match(/\{[^}]+\}/g) || [];
  const validTokens: string[] = [];
  const aliasTokens: { token: string; suggested: string }[] = [];
  const unknownTokens: string[] = [];

  for (const token of matches) {
    if ((STANDARD_VARIABLES as readonly string[]).includes(token)) {
      if (!validTokens.includes(token)) validTokens.push(token);
    } else if (KNOWN_VARIABLE_ALIASES[token]) {
      if (!aliasTokens.some((a) => a.token === token)) {
        aliasTokens.push({ token, suggested: KNOWN_VARIABLE_ALIASES[token] });
      }
    } else if (!unknownTokens.includes(token)) {
      unknownTokens.push(token);
    }
  }

  return {
    totalTokens: matches.length,
    validTokens,
    aliasTokens,
    unknownTokens,
    isAllValid: aliasTokens.length === 0 && unknownTokens.length === 0,
  };
}

export function renderTemplatePreviewText(body: string, activeProfile: StudentSampleProfile): string {
  let result = body
    .replace(/{name}/g, activeProfile.name)
    .replace(/{amount}/g, activeProfile.amount)
    .replace(/{duedate}/g, activeProfile.duedate)
    .replace(/{planname}/g, activeProfile.planname)
    .replace(/{libraryname}/g, activeProfile.libraryname)
    .replace(/{phone}/g, activeProfile.phone)
    .replace(/{seat}/g, activeProfile.seat);

  Object.entries(KNOWN_VARIABLE_ALIASES).forEach(([alias, standard]) => {
    const standardKey = standard.replace(/[{}]/g, '') as keyof StudentSampleProfile;
    const val = activeProfile[standardKey];
    if (typeof val === 'string') {
      result = result.replaceAll(alias, val);
    }
  });

  return result;
}

export function renderDefaultTemplatePreview(body: string): string {
  return body
    .replace(/{(?:name|student_name|student)}/g, 'Rahul Sharma')
    .replace(/{(?:amount|fee|fees)}/g, PREVIEW_SAMPLE_AMOUNT)
    .replace(/{(?:duedate|due_date|date)}/g, '15-Apr-2026')
    .replace(/{(?:planname|plan)}/g, 'Monthly Plan')
    .replace(/{(?:libraryname|branch)}/g, 'Library OS')
    .replace(/{(?:phone|mobile)}/g, '+91 98765 43210')
    .replace(/{(?:seat|seat_no)}/g, 'S-03');
}
