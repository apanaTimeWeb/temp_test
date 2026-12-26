// RESPONSIBILITY: Semantic WCAG-compliant visual metadata for WhatsApp templates and variable chips.

import type {
  StudentSampleProfile,
  TemplateDispatchChannel,
  TemplateMeta,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { Coins, Handshake, Megaphone, Receipt, RotateCcw, UserX } from 'lucide-react';

/** Returns i18n keys for an honest dispatch mode badge strictly from the backend template dispatchChannel field. */
export function resolveDispatchBadgeKeys(channel: TemplateDispatchChannel | undefined): {
  tagKey: 'dispatch_api_tag' | 'dispatch_web_tag' | 'dispatch_unconfigured_tag';
  descKey: 'dispatch_api_desc' | 'dispatch_web_desc' | 'dispatch_unconfigured_desc';
} {
  if (channel === 'auto_api_single') {
    return { tagKey: 'dispatch_api_tag', descKey: 'dispatch_api_desc' };
  }
  if (channel === 'manual_free_web') {
    return { tagKey: 'dispatch_web_tag', descKey: 'dispatch_web_desc' };
  }
  return { tagKey: 'dispatch_unconfigured_tag', descKey: 'dispatch_unconfigured_desc' };
}

/** Returns an honest dispatch mode badge strictly from the backend template dispatchChannel field. */
export function resolveDispatchBadgeLabel(channel: TemplateDispatchChannel | undefined): {
  tag: string;
  desc: string;
} {
  if (channel === 'auto_api_single') {
    return { tag: 'API (Queued)', desc: 'Queued for server API dispatch when provider is configured' };
  }
  if (channel === 'manual_free_web') {
    return { tag: 'Free Web', desc: 'Dispatched manually via WhatsApp Web' };
  }
  return { tag: 'Unconfigured', desc: 'Dispatch mode not configured on server' };
}

export const TOKEN_BADGE_MAP: Record<string, { field: keyof StudentSampleProfile; badgeColor: string }> = {
  '{name}': { field: 'name', badgeColor: 'bg-success-bg text-success-text border-success' },
  '{amount}': { field: 'amount', badgeColor: 'bg-warning-bg text-warning-text border-warning' },
  '{duedate}': { field: 'duedate', badgeColor: 'bg-danger-bg text-danger-text border-danger' },
  '{planname}': { field: 'planname', badgeColor: 'bg-surface text-text-primary border-border-focus' },
  '{libraryname}': { field: 'libraryname', badgeColor: 'bg-surface text-text-primary border-border-focus' },
  '{phone}': { field: 'phone', badgeColor: 'bg-info-bg text-info-text border-info' },
  '{seat}': { field: 'seat', badgeColor: 'bg-info-bg text-info-text border-info' },
};

export const VARIABLE_CHIP_CONFIGS: Record<
  string,
  { bg: string; text: string; border: string; hover: string; title: string }
> = {
  '{name}': { bg: 'bg-success-bg', text: 'text-success-text', border: 'border-success', hover: 'hover:border-border-focus', title: 'Member Name' },
  '{amount}': { bg: 'bg-warning-bg', text: 'text-warning-text', border: 'border-warning', hover: 'hover:border-border-focus', title: 'Due Amount' },
  '{duedate}': { bg: 'bg-danger-bg', text: 'text-danger-text', border: 'border-danger', hover: 'hover:border-border-focus', title: 'Due Date' },
  '{planname}': { bg: 'bg-surface', text: 'text-text-primary', border: 'border-border', hover: 'hover:border-border-focus', title: 'Membership Plan' },
  '{libraryname}': { bg: 'bg-surface', text: 'text-text-primary', border: 'border-border', hover: 'hover:border-border-focus', title: 'Branch Name' },
  '{phone}': { bg: 'bg-info-bg', text: 'text-info-text', border: 'border-info', hover: 'hover:border-border-focus', title: 'Contact Number' },
  '{seat}': { bg: 'bg-info-bg', text: 'text-info-text', border: 'border-info', hover: 'hover:border-border-focus', title: 'Seat Tag' },
};

export const TEMPLATE_CONFIGS: Record<string, TemplateMeta> = {
  welcome: {
    icon: <Megaphone size={16} aria-hidden="true" />,
    conditionTag: 'API (Queued)',
    conditionDesc: 'Queued for server API dispatch on admission (provider required)',
    badge: 'bg-success-bg text-success-text border-success',
    iconBox: 'bg-success-bg text-success-text border-success',
    accentBorder: 'border-l-4 border-l-success',
    ring: 'ring-success border-success',
  },
  fee_reminder: {
    icon: <Coins size={16} aria-hidden="true" />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web',
    badge: 'bg-warning-bg text-warning-text border-warning',
    iconBox: 'bg-warning-bg text-warning-text border-warning',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning border-warning',
  },
  renewal: {
    icon: <RotateCcw size={16} aria-hidden="true" />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually via WhatsApp Web',
    badge: 'bg-surface text-text-primary border-border-focus',
    iconBox: 'bg-surface text-text-primary border-border-focus',
    accentBorder: 'border-l-4 border-l-primary',
    ring: 'ring-border-focus border-border-focus',
  },
  receipt: {
    icon: <Receipt size={16} aria-hidden="true" />,
    conditionTag: 'API (Queued)',
    conditionDesc: 'Queued for server API dispatch on fee payment (provider required)',
    badge: 'bg-info-bg text-info-text border-info',
    iconBox: 'bg-info-bg text-info-text border-info',
    accentBorder: 'border-l-4 border-l-info',
    ring: 'ring-info border-info',
  },
  notice: {
    icon: <Megaphone size={16} aria-hidden="true" />,
    conditionTag: 'Free Web',
    conditionDesc: 'Broadcast manually via WhatsApp Web',
    badge: 'bg-surface text-text-primary border-border-focus',
    iconBox: 'bg-surface text-text-primary border-border-focus',
    accentBorder: 'border-l-4 border-l-primary',
    ring: 'ring-border-focus border-border-focus',
  },
  absentee: {
    icon: <UserX size={16} aria-hidden="true" />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually to guardian via WhatsApp Web',
    badge: 'bg-danger-bg text-danger-text border-danger',
    iconBox: 'bg-danger-bg text-danger-text border-danger',
    accentBorder: 'border-l-4 border-l-danger',
    ring: 'ring-danger border-danger',
  },
  ptp: {
    icon: <Handshake size={16} aria-hidden="true" />,
    conditionTag: 'Free Web',
    conditionDesc: 'Dispatched manually on commitment date',
    badge: 'bg-warning-bg text-warning-text border-warning',
    iconBox: 'bg-warning-bg text-warning-text border-warning',
    accentBorder: 'border-l-4 border-l-warning',
    ring: 'ring-warning border-warning',
  },
};
