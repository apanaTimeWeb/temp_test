'use client';

import { ManagerMembersDirectoryAvatar } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryAvatar';
import { MANAGER_MEMBERS_STATUS_BADGES } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryConstants';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { formatManagerMemberDirectoryCalendarDate } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import { displayValue } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDisplayValue';
import { maskManagerMemberPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryPrivacy';
import { Eye, IndianRupee, MessageCircle, ShieldCheck } from 'lucide-react';

interface ManagerMembersDirectoryTableRowProps {
  member: ManagerMembersDirectoryRecord;
  locale: string;
  isSelected?: boolean;
  onToggleSelectOne?: (id: string) => void;
  onSelectMemberProfile: (id: string) => void;
  onPreviewMember: (member: ManagerMembersDirectoryRecord) => void;
  onQuickCollectFee: (e: React.MouseEvent, member: ManagerMembersDirectoryRecord) => void;
  onQuickWhatsApp?: (member: ManagerMembersDirectoryRecord) => void;
  tManagerUi: (key: string) => string;
}

export function ManagerMembersDirectoryTableRow({
  member,
  locale,
  isSelected = false,
  onToggleSelectOne,
  onSelectMemberProfile,
  onPreviewMember,
  onQuickCollectFee,
  onQuickWhatsApp,
  tManagerUi,
}: ManagerMembersDirectoryTableRowProps) {
  const badge = (MANAGER_MEMBERS_STATUS_BADGES as Record<string, { readonly className: string; readonly labelKey: string }>)[member.status];
  const dueMinor = typeof member.dueFeeMinor === 'number' && Number.isFinite(member.dueFeeMinor) ? member.dueFeeMinor : 0;
  const hasFeeDue = dueMinor > 0 || member.feeStatus === 'DUE';
  const dueLabel = dueMinor > 0
    ? `DUE ${new Intl.NumberFormat(locale === 'hi' || locale === 'hi-IN' ? 'hi-IN' : 'en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: dueMinor % 100 === 0 ? 0 : 2 }).format(dueMinor / 100)}`
    : 'DUE';

  return (
    <tr
      tabIndex={0}
      onClick={() => onSelectMemberProfile(member.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectMemberProfile(member.id);
        }
      }}
      className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface h-12 cursor-pointer motion-safe:transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      {onToggleSelectOne && (
        <td className="px-3 py-3 align-middle w-10" onClick={(e) => e.stopPropagation()}>
          <input
            id={`mgr-dir-select-${member.id}`}
            name={`selectMember_${member.id}`}
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelectOne(member.id)}
            aria-label={`Select member ${member.name}`}
            className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
          />
        </td>
      )}
      <td className="px-3 py-3 align-middle">
        <span className="font-mono text-primary-text font-semibold group-hover:underline" title={member.smartId ? undefined : member.id}>
          {member.smartId?.trim() || (member.id.length > 16 ? `${member.id.slice(0, 8)}…` : member.id)}
        </span>
      </td>
      <td className="px-3 py-3 align-middle font-bold text-primary-text group-hover:text-primary-hover">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreviewMember(member);
            }}
            className="min-h-11 min-w-11 w-11 h-11 rounded-full border border-primary bg-surface-zebra flex items-center justify-center shrink-0 overflow-hidden cursor-pointer hover:ring-2 hover:ring-focus-ring motion-safe:transition-all text-xs font-bold text-primary-text"
            title={`Preview Photo & KYC of ${member.name}`}
            aria-label={`Preview photo of ${member.name}`}
          >
            <ManagerMembersDirectoryAvatar
              photoUrl={member.photoUrl}
              name={member.name}
              sizePx={44}
              fallback={member.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
            />
          </button>
          <div>
            <span className="block leading-tight">{member.name}</span>
            <span className="text-xs text-text-secondary font-normal block">
              {member.seat ? `${tManagerUi('seat_prefix')} ${member.seat}` : tManagerUi('general_study')} · {displayValue(member.shift)}
            </span>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 align-middle">{maskManagerMemberPhone(member.phone)}</td>
      <td className="px-3 py-3 align-middle">
        <span className="mgr-badge mgr-badge--info">{member.type}</span>
      </td>
      <td className="px-3 py-3 align-middle">
        <div className="flex flex-col items-start gap-1">
          <span className={`mgr-badge ${badge?.className ?? 'mgr-badge--neutral'}`}>
            {badge ? tManagerUi(badge.labelKey) : tManagerUi('status_unknown')}
          </span>
          {hasFeeDue && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-bold bg-danger-bg text-danger-text border border-danger whitespace-nowrap">
              {dueLabel}
            </span>
          )}
        </div>
      </td>
      <td className="px-3 py-3 align-middle">{formatManagerMemberDirectoryCalendarDate(displayValue(member.expiryDate), locale)}</td>
      <td className="px-3 py-3 align-middle text-right">
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={(e) => onQuickCollectFee(e, member)}
            className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-lg bg-success-bg text-success-text border border-success hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
            aria-label={`${tManagerUi('action_collect_fee')} ${member.name}`}
          >
            <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
            <span className="hidden lg:inline text-xs font-semibold ml-1">{tManagerUi('action_fee')}</span>
          </button>

          {onQuickWhatsApp && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickWhatsApp(member);
              }}
              aria-label={`${tManagerUi('action_whatsapp')} ${member.name}`}
              className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-lg bg-success-bg text-success-text border border-success hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
            >
              <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline text-xs font-semibold ml-1">{tManagerUi('action_whatsapp')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPreviewMember(member);
            }}
            className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-lg bg-primary-subtle text-primary-text border border-primary hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
            title={`Preview Photo & KYC for ${member.name}`}
          >
            <ShieldCheck size={13} aria-hidden="true" />
            <span className="hidden md:inline text-xs font-semibold ml-1">KYC</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectMemberProfile(member.id);
            }}
            className="inline-flex items-center justify-center min-h-11 min-w-11 px-2.5 rounded-lg bg-info-bg text-info-text border border-info hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-sm"
            title={`View profile of ${member.name}`}
          >
            <Eye size={13} />
            <span className="text-xs font-semibold ml-1">View</span>
          </button>
        </div>
      </td>
    </tr>
  );
}
