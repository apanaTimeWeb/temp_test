'use client';
// RESPONSIBILITY: AdminMembersDirectoryMemberMobileCards component owned by admin_members.

import { AdminMembersDirectoryAvatar } from '@/app/frontend_admin/admin_members/members_directory/components/AdminMembersDirectoryAvatar';
import type { AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { getCurrentUser } from '@/lib/auth';
import { displayValue } from '@/lib/display_value';
import { toast } from '@/lib/toast';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { Armchair, CalendarClock, CreditCard, Eye, Mail, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminMembersDirectoryMemberMobileCardsProps {
  visibleMembers: readonly AdminMembersMember[];
  selectedIds: string[];
  onToggleSelectOne?: (id: string) => void;
  onSelectMember: (member: AdminMembersMember) => void;
  onAction: (action: string, member: AdminMembersMember) => void;
  onDeleteMember?: (member: AdminMembersMember) => void;
  canMutate?: boolean;
  statusLabel: (status: AdminMembersMember['status']) => string;
  expiryLabel: (date: string) => string;
}

export default function AdminMembersDirectoryMemberMobileCards({
  visibleMembers,
  selectedIds,
  onToggleSelectOne,
  onSelectMember,
  onAction,
  onDeleteMember,
  canMutate = true,
  statusLabel,
  expiryLabel,
}: AdminMembersDirectoryMemberMobileCardsProps) {
  const t = useTranslations('ADMIN_MEMBERS');

  const getStatusBadge = (status: AdminMembersMember['status']) => {
    switch (status) {
      case 'Active': return 'border border-success bg-success-bg text-success-text';
      case 'Expired': return 'border border-danger bg-danger-bg text-danger-text';
      case 'Suspended': return 'border border-warning bg-warning-bg text-warning-text';
      case 'Blocked': return 'border border-danger bg-danger-bg text-danger-text';
      default: return 'border border-border bg-surface-highlight text-text-secondary';
    }
  };

  return (
    <div className="grid gap-3.5 md:hidden" role="list" aria-label={t('TABLE_MEMBER')}>
      {visibleMembers.map((member) => (
        <article key={`mobile-${member.id}`} role="listitem" className="rounded-2xl border border-border bg-card p-4 shadow-card space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {onToggleSelectOne && (
                <input
                  id={`admin-dir-mobile-select-${member.id}`}
                  name={`selectMemberMobile_${member.id}`}
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-border bg-input text-primary-text focus-visible:ring-2 focus-visible:ring-focus-ring"
                  checked={selectedIds.includes(member.id)}
                  onChange={() => onToggleSelectOne(member.id)}
                  aria-label={t('SELECT_MEMBER', { name: member.name })}
                />
              )}
              <div className="w-10 h-10 rounded-xl border border-border-focus bg-primary-subtle overflow-hidden flex items-center justify-center shrink-0 font-bold text-xs text-primary-text">
                <AdminMembersDirectoryAvatar photoUrl={member.photoUrl} name={member.name} sizePx={40} className="w-10 h-10 flex items-center justify-center" />
              </div>
              <div className="min-w-0">
                <button type="button" className="text-start font-semibold text-text-primary underline-offset-2 hover:underline hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => onSelectMember(member)}>
                  {displayValue(member.name)}
                </button>
                <div className="mt-0.5"><span className="font-mono text-xs text-text-secondary">{displayValue(member.memberCode ?? member.id)}</span></div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(member.status)}`}>{statusLabel(member.status)}</span>
              {member.feeStatus && member.feeStatus !== 'Paid' ? (
                <span className="rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-text">{member.feeStatus}</span>
              ) : null}
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-2 text-xs border-t border-border pt-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-text-secondary font-medium min-w-20">{t('TABLE_CONTACT')}:</span>
              <dd className="break-words text-text-primary flex-1 font-mono">
                <span className="block">{displayValue(member.email)}</span>
                {member.phone ? <span className="block text-text-secondary">{member.phone}</span> : null}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-text-secondary font-medium min-w-20 flex items-center gap-1"><CreditCard size={11} className="text-purple-text shrink-0" aria-hidden="true" /> {t('TABLE_PLAN')}:</span>
              <dd className="text-purple-text font-medium">{displayValue(member.plan)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-text-secondary font-medium min-w-20 flex items-center gap-1"><Armchair size={11} className="text-info-text shrink-0" aria-hidden="true" /> Seat:</span>
              <dd className="text-text-primary">{member.seat ? `Seat ${member.seat}` : '—'}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-text-secondary font-medium min-w-20 flex items-center gap-1"><CalendarClock size={11} className="text-danger-text shrink-0" aria-hidden="true" /> {t('TABLE_EXPIRY')}:</span>
              <dd className="text-text-secondary">{expiryLabel(member.expiryDate)}</dd>
            </div>
          </dl>

          <div className="relative flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <button type="button" className="min-h-11 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 text-xs font-semibold text-info-text hover:opacity-90 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => onSelectMember(member)}>
              <Eye size={14} aria-hidden="true" /> {t('ACTION_VIEW_DETAILS')}
            </button>
            <button type="button" className="min-h-11 rounded-xl border border-border bg-surface-highlight px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover inline-flex items-center justify-center gap-1.5 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={`${t('ACTION_EDIT_MEMBER')} ${member.name}`} title={canMutate ? t('ACTION_EDIT_MEMBER') : t('ACTION_EDIT_API_REQUIRED')} onClick={() => onAction('edit', member)}>
              <Pencil size={14} aria-hidden="true" /> {t('ACTION_EDIT_MEMBER')}
            </button>
            {member.email && (
              <a href={`mailto:${member.email}?subject=${encodeURIComponent('Library Notice')}&body=${encodeURIComponent(`Dear ${member.name},\n\n`)}`} className="min-h-11 rounded-xl border border-border bg-purple-bg px-3 text-xs font-semibold text-purple-text hover:opacity-90 inline-flex items-center justify-center gap-1.5 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={`Email ${member.name}`} title={`Email ${member.name}`}>
                <Mail size={14} aria-hidden="true" /> Email
              </a>
            )}
            <button
              type="button"
              className="min-h-11 rounded-xl border border-success bg-success-bg px-3 text-xs font-semibold text-success-text hover:opacity-90 inline-flex items-center justify-center gap-1.5 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={`Chat with ${member.name} on WhatsApp`}
              onClick={() => {
                const digits = (member.phone || '').replace(/\D/g, '');
                const clean = digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
                const phone = clean.length === 10 ? `91${clean}` : clean;
                if (!phone || phone.length < 7) {
                  toast.error(t('WHATSAPP_PHONE_MISSING'), { id: 'admin-members-whatsapp-no-phone' });
                  return;
                }
                const user = getCurrentUser('admin');
                const org = user?.libraryName?.trim() || user?.branchName?.trim() || 'Library Administration';
                const message = `Hello ${member.name}, greetings from ${org}!`;
                const popup = window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
                if (popup) popup.opener = null;
                recordAdminManualWhatsappDispatch({
                  recipientPhone: phone,
                  messageContent: message,
                  messageType: 'member_direct',
                  memberId: member.id,
                  branchId: member.branchId,
                });
              }}
            >
              <MessageSquare size={14} aria-hidden="true" /> WhatsApp
            </button>
            {onDeleteMember && (
              <button
                type="button"
                className="min-h-11 rounded-xl border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 inline-flex items-center justify-center gap-1.5 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-label={`Delete ${member.name}`}
                title={`Delete ${member.name}`}
                onClick={() => onDeleteMember(member)}
              >
                <Trash2 size={14} aria-hidden="true" /> {t('ACTION_DELETE_MEMBER')}
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
