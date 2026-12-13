import React from 'react';
import { Coins, Handshake, Megaphone, Receipt, RotateCcw, UserX } from 'lucide-react';
import type { TemplateMeta } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesSidebar';
import type { StudentSampleProfile } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

export const TOKEN_BADGE_MAP: Record<string, { field: keyof StudentSampleProfile; badgeColor: string }> = {
  '{name}': { field: 'name', badgeColor: 'bg-success/20 text-success border-success/40' },
  '{amount}': { field: 'amount', badgeColor: 'bg-warning/20 text-warning border-warning/40' },
  '{duedate}': { field: 'duedate', badgeColor: 'bg-danger/20 text-danger border-danger/40' },
  '{planname}': { field: 'planname', badgeColor: 'bg-accent/20 text-accent border-accent/40' },
  '{libraryname}': { field: 'libraryname', badgeColor: 'bg-primary/20 text-primary border-primary/40' },
  '{phone}': { field: 'phone', badgeColor: 'bg-info/20 text-info border-info/40' },
  '{seat}': { field: 'seat', badgeColor: 'bg-info/20 text-info border-info/40' },
};

export const VARIABLE_CHIP_CONFIGS: Record<string, { bg: string; text: string; border: string; hover: string; title: string }> = {
  '{name}': { bg: 'bg-success/10', text: 'text-success', border: 'border-success/30', hover: 'hover:bg-success/20 hover:border-success/50', title: 'Student Full Name' },
  '{amount}': { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/30', hover: 'hover:bg-warning/20 hover:border-warning/50', title: 'Payable / Due Amount' },
  '{duedate}': { bg: 'bg-danger/10', text: 'text-danger', border: 'border-danger/30', hover: 'hover:bg-danger/20 hover:border-danger/50', title: 'Payment / Renewal Due Date' },
  '{planname}': { bg: 'bg-accent/10', text: 'text-accent', border: 'border-accent/30', hover: 'hover:bg-accent/20 hover:border-accent/50', title: 'Membership Plan Name' },
  '{libraryname}': { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/30', hover: 'hover:bg-primary/20 hover:border-primary/50', title: 'Branch / Library Name' },
  '{phone}': { bg: 'bg-info/10', text: 'text-info', border: 'border-info/30', hover: 'hover:bg-info/20 hover:border-info/50', title: 'Student / Parent Contact' },
  '{seat}': { bg: 'bg-info/10', text: 'text-info', border: 'border-info/30', hover: 'hover:bg-info/20 hover:border-info/50', title: 'Assigned Seat Number' },
};

export const TEMPLATE_CONFIGS: Record<string, TemplateMeta> = {
  welcome: {
    icon: <Megaphone size={16} />,
    conditionTag: 'Auto-API (1x)',
    conditionDesc: 'Auto-sent 1x via Server API on student admission',
    badge: 'bg-success/10 text-success border-success/25',
    iconBox: 'bg-success/10 text-success border-success/25',
    accentBorder: 'border-l-4 border-l-success',
    ring: 'ring-success/20 border-success/40',
  },
  fee_reminder: {
    icon: <Coins size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-warning/10 text-warning border-warning/25',
    iconBox: 'bg-warning/10 text-warning border-warning/25',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning/20 border-warning/40',
  },
  renewal: {
    icon: <RotateCcw size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-accent/10 text-accent border-accent/25',
    iconBox: 'bg-accent/10 text-accent border-accent/25',
    accentBorder: 'border-l-4 border-l-accent',
    ring: 'ring-accent/20 border-accent/40',
  },
  receipt: {
    icon: <Receipt size={16} />,
    conditionTag: 'Auto-API (1x)',
    conditionDesc: 'Auto-sent 1x via Server API on fee payment',
    badge: 'bg-info/10 text-info border-info/25',
    iconBox: 'bg-info/10 text-info border-info/25',
    accentBorder: 'border-l-4 border-l-info',
    ring: 'ring-info/20 border-info/40',
  },
  notice: {
    icon: <Megaphone size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Broadcast manually via WhatsApp Web (Zero Cost)',
    badge: 'bg-primary/10 text-primary border-primary/25',
    iconBox: 'bg-primary/10 text-primary border-primary/25',
    accentBorder: 'border-l-4 border-l-primary',
    ring: 'ring-primary/20 border-primary/40',
  },
  absentee: {
    icon: <UserX size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually to parent via WhatsApp Web (Zero Cost)',
    badge: 'bg-danger/10 text-danger border-danger/25',
    iconBox: 'bg-danger/10 text-danger border-danger/25',
    accentBorder: 'border-l-4 border-l-danger',
    ring: 'ring-danger/20 border-danger/40',
  },
  ptp: {
    icon: <Handshake size={16} />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually on commitment date via WhatsApp Web (Zero Cost)',
    badge: 'bg-warning/10 text-warning border-warning/25',
    iconBox: 'bg-warning/10 text-warning border-warning/25',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning/20 border-warning/40',
  },
};
