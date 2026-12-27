'use client';
// RESPONSIBILITY: Accessible localized custom persona inputs for live WhatsApp template preview.

import { MANAGER_WHATSAPP_TEMPLATES_LIMITS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import {
  createDefaultCustomProfile,
  CUSTOM_AMOUNT_PLACEHOLDER,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesPreviewConstants';
import type { StudentSampleProfile } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { Armchair, BookOpen, Calendar, IndianRupee, MapPin, RotateCcw, SlidersHorizontal, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';

interface ManagerCommunicationWhatsappTemplatesCustomPersonaCardProps {
  customProfile: StudentSampleProfile;
  setCustomProfile: React.Dispatch<React.SetStateAction<StudentSampleProfile>>;
}

export function ManagerCommunicationWhatsappTemplatesCustomPersonaCard({
  customProfile,
  setCustomProfile,
}: ManagerCommunicationWhatsappTemplatesCustomPersonaCardProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');

  const fields: Array<{
    id: string;
    key: keyof StudentSampleProfile;
    label: string;
    placeholder: string;
    icon: typeof User;
    iconClass: string;
  }> = [
    { id: 'mwt-custom-name', key: 'name', label: `${tUi('persona_name_label')} {name}`, placeholder: 'e.g. Rohit Verma', icon: User, iconClass: 'text-success-text' },
    { id: 'mwt-custom-amount', key: 'amount', label: `${tUi('persona_amount_label')} {amount}`, placeholder: CUSTOM_AMOUNT_PLACEHOLDER, icon: IndianRupee, iconClass: 'text-warning-text' },
    { id: 'mwt-custom-duedate', key: 'duedate', label: `${tUi('persona_duedate_label')} {duedate}`, placeholder: 'e.g. 25-Apr-2026', icon: Calendar, iconClass: 'text-danger-text' },
    { id: 'mwt-custom-planname', key: 'planname', label: `${tUi('persona_plan_label')} {planname}`, placeholder: 'e.g. Morning Shift', icon: BookOpen, iconClass: 'text-text-primary' },
    { id: 'mwt-custom-seat', key: 'seat', label: `${tUi('persona_seat_label')} {seat}`, placeholder: 'e.g. Seat S-14 (Hall A)', icon: Armchair, iconClass: 'text-info-text' },
    { id: 'mwt-custom-library', key: 'libraryname', label: `${tUi('persona_library_label')} {libraryname}`, placeholder: tUi('persona_library_placeholder'), icon: MapPin, iconClass: 'text-text-primary' },
  ];

  return (
    <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
          <SlidersHorizontal size={13} className="text-info-text" aria-hidden="true" />
          <span>{tUi('persona_heading')}</span>
        </p>
        <button
          type="button"
          onClick={() => setCustomProfile(createDefaultCustomProfile())}
          className="inline-flex min-h-11 items-center gap-1 px-2.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>{tUi('persona_reset_btn')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
        {fields.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.id}>
              <label htmlFor={field.id} className="text-xs text-text-secondary mb-1 flex items-center gap-1">
                <Icon size={12} className={field.iconClass} aria-hidden="true" />
                <span>{field.label}</span>
              </label>
              <input
                id={field.id}
                name={String(field.key)}
                data-testid={`manager_whatsapp_templates-persona-${String(field.key)}`}
                maxLength={MANAGER_WHATSAPP_TEMPLATES_LIMITS.CUSTOM_FIELD_MAX}
                type="text"
                value={customProfile[field.key]}
                onChange={(e) => setCustomProfile((prev) => ({ ...prev, [field.key]: e.target.value }))}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus"
                placeholder={field.placeholder}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
