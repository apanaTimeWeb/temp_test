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
