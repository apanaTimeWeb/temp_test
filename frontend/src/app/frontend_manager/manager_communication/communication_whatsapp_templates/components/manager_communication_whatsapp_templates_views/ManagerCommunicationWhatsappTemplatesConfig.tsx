import React from 'react';
import { Coins, Handshake, Megaphone, Receipt, RotateCcw, UserX } from 'lucide-react';
import type { TemplateMeta } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesSidebar';
import type { StudentSampleProfile } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

export const TOKEN_BADGE_MAP: Record<string, { field: keyof StudentSampleProfile; badgeColor: string }> = {
  '{name}': { field: 'name', badgeColor: 'bg-success-bg text-success border-success' },
  '{amount}': { field: 'amount', badgeColor: 'bg-warning-bg text-warning border-warning' },
  '{duedate}': { field: 'duedate', badgeColor: 'bg-danger-bg text-danger border-danger' },
  '{planname}': { field: 'planname', badgeColor: 'bg-accent text-accent border-accent' },
  '{libraryname}': { field: 'libraryname', badgeColor: 'bg-primary-soft text-text-primary border-primary' },
  '{phone}': { field: 'phone', badgeColor: 'bg-info-bg text-info border-info' },
  '{seat}': { field: 'seat', badgeColor: 'bg-info-bg text-info border-info' },
};

export const VARIABLE_CHIP_CONFIGS: Record<string, { bg: string; text: string; border: string; hover: string; title: string }> = {
  '{name}': { bg: 'bg-success-bg', text: 'text-success', border: 'border-success', hover: 'hover:bg-success-bg hover:border-success', title: 'Student Full Name' },
  '{amount}': { bg: 'bg-warning-bg', text: 'text-warning', border: 'border-warning', hover: 'hover:bg-warning-bg hover:border-warning', title: 'Payable / Due Amount' },
  '{duedate}': { bg: 'bg-danger-bg', text: 'text-danger', border: 'border-danger', hover: 'hover:bg-danger-bg hover:border-danger', title: 'Payment / Renewal Due Date' },
  '{planname}': { bg: 'bg-accent', text: 'text-accent', border: 'border-accent', hover: 'hover:bg-accent hover:border-accent', title: 'Membership Plan Name' },
  '{libraryname}': { bg: 'bg-primary-soft', text: 'text-text-primary', border: 'border-primary', hover: 'hover:bg-primary-soft hover:border-primary', title: 'Branch / Library Name' },
  '{phone}': { bg: 'bg-info-bg', text: 'text-info', border: 'border-info', hover: 'hover:bg-info-bg hover:border-info', title: 'Student / Parent Contact' },
  '{seat}': { bg: 'bg-info-bg', text: 'text-info', border: 'border-info', hover: 'hover:bg-info-bg hover:border-info', title: 'Assigned Seat Number' },
};

export const TEMPLATE_CONFIGS: Record<string, TemplateMeta> = {
  welcome: {
    icon: <Megaphone size={16} />,
    conditionTag: 'Auto-API (1x)',
    conditionDesc: 'Auto-sent 1x via Server API on student admission',
    badge: 'bg-success-bg text-success border-success',
    iconBox: 'bg-success-bg text-success border-success',
    accentBorder: 'border-l-4 border-l-success',
    ring: 'ring-success border-success',
  },
  fee_reminder: {
    icon: <Coins size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-warning-bg text-warning border-warning',
    iconBox: 'bg-warning-bg text-warning border-warning',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning border-warning',
  },
  renewal: {
    icon: <RotateCcw size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-accent text-accent border-accent',
    iconBox: 'bg-accent text-accent border-accent',
    accentBorder: 'border-l-4 border-l-accent',
    ring: 'ring-accent border-accent',
  },
  receipt: {
    icon: <Receipt size={16} />,
    conditionTag: 'Auto-API (1x)',
    conditionDesc: 'Auto-sent 1x via Server API on fee payment',
    badge: 'bg-info-bg text-info border-info',
    iconBox: 'bg-info-bg text-info border-info',
    accentBorder: 'border-l-4 border-l-info',
    ring: 'ring-info border-info',
  },
  notice: {
    icon: <Megaphone size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Broadcast manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-primary-soft text-text-primary border-primary',
    iconBox: 'bg-primary-soft text-text-primary border-primary',
    accentBorder: 'border-l-4 border-l-primary',
    ring: 'ring-focus-ring border-primary',
  },
  absentee: {
    icon: <UserX size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually to parent via WhatsApp Web (Zero Cost)',
    badge: 'bg-danger-bg text-danger border-danger',
    iconBox: 'bg-danger-bg text-danger border-danger',
    accentBorder: 'border-l-4 border-l-danger',
    ring: 'ring-danger border-danger',
  },
  ptp: {
    icon: <Handshake size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually on commitment date via WhatsApp Web (Zero Cost)',
    badge: 'bg-warning-bg text-warning border-warning',
    iconBox: 'bg-warning-bg text-warning border-warning',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning border-warning',
  },
};
