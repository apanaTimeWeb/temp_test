'use client';

import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { maskAlumniPhoneForDisplay } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniCsv';
import { formatAlumniCurrency, getDepositSettlementFinanceUrl } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { AlertTriangle, Award, Briefcase, Calendar, CheckCircle2, Clock, ExternalLink, GraduationCap, Phone, Quote, ShieldCheck, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerMembersAlumniTableRow({
  alumnus,
  onDeleteAlumni,
}: {
  alumnus: MembersAlumniRow;
  onDeleteAlumni?: (id: string) => void;
}) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const maskedPhone = maskAlumniPhoneForDisplay(alumnus.phone);
  const displayAlumniId = alumnus.smartId?.trim() || (alumnus.id.length > 16 ? `${alumnus.id.slice(0, 8)}…` : alumnus.id);

  return (
    <tr className="border-b border-border last:border-0 hover:bg-surface-hover motion-safe:transition-colors">
      <td className="py-3 px-4 font-mono font-bold text-primary-text text-xs align-middle whitespace-nowrap" title={alumnus.id}>{displayAlumniId}</td>
      <td className="py-3 px-4 font-semibold text-text-primary text-xs align-middle whitespace-nowrap">{alumnus.name}</td>
      <td className="py-3 px-4 font-mono text-text-secondary text-xs align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Phone size={13} className="text-info-text shrink-0" aria-hidden="true" />
          <span>{maskedPhone}</span>
        </span>
      </td>
      <td className="py-3 px-4 align-middle whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-success-text text-xs inline-flex items-center gap-1.5">
            <Award size={13} className="text-success-text shrink-0" aria-hidden="true" />
            <span>{alumnus.exam}</span>
          </span>
          {alumnus.designation ? (
            <span className="text-[11px] text-text-secondary inline-flex items-center gap-1">
              <Briefcase size={12} className="text-info-text shrink-0" aria-hidden="true" />
              <span>{alumnus.designation}</span>
            </span>
          ) : null}
        </div>
      </td>
      <td className="py-3 px-4 text-text-secondary text-xs align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Calendar size={13} className="text-primary-text shrink-0" aria-hidden="true" />
          <span>{alumnus.leftDate}</span>
        </span>
      </td>
      <td className="py-3 px-4 text-text-secondary text-xs align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Clock size={13} className="text-warning-text shrink-0" aria-hidden="true" />
          <span>{alumnus.duration}</span>
        </span>
      </td>
      <td className="py-3 px-4 align-middle max-w-[200px] lg:max-w-[260px]">
        {alumnus.testimonial ? (
          <div className="flex items-start gap-1.5 text-xs text-text-secondary italic" title={alumnus.testimonial}>
            <Quote size={13} className="text-primary-text shrink-0 mt-0.5" aria-hidden="true" />
            <span className="line-clamp-2 leading-relaxed">{alumnus.testimonial}</span>
          </div>
        ) : (
          <span className="text-xs text-text-secondary opacity-60">—</span>
        )}
      </td>
      <td className="py-3 px-4 align-middle whitespace-nowrap" data-testid={`alumni-deposit-clearance-${alumnus.id}`}>
        {alumnus.depositSettlementStatus === 'Held' ? (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
              <AlertTriangle size={12} className="shrink-0 text-warning-text" aria-hidden="true" />
              <span>{alumnus.depositAmount ? tManagerUi('deposit_held_badge', { amount: formatAlumniCurrency(alumnus.depositAmount, alumnus.currency || 'INR') }) : 'Deposit Held'}</span>
            </span>
            <a
              href={getDepositSettlementFinanceUrl(alumnus.memberId || alumnus.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-warning-text hover:opacity-80 hover:underline px-2.5 py-1 rounded-lg bg-warning-bg border border-warning motion-safe:transition-colors"
              title={tManagerUi('settle_deposit_link_title', { name: alumnus.name })}
            >
              <span>{tManagerUi('settle_label')}</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>
        ) : alumnus.depositSettlementStatus === 'Refunded' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
            <CheckCircle2 size={12} className="shrink-0 text-success-text" aria-hidden="true" />
            <span>{tManagerUi('deposit_refunded_badge', { amount: alumnus.depositAmount ? formatAlumniCurrency(alumnus.depositAmount, alumnus.currency || 'INR') : '' })}</span>
          </span>
        ) : alumnus.depositSettlementStatus === 'Settled' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
            <CheckCircle2 size={12} className="shrink-0 text-success-text" aria-hidden="true" />
            <span>{tManagerUi('deposit_settled_badge')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
            <ShieldCheck size={13} className="shrink-0 text-success-text" aria-hidden="true" />
            <span>{tManagerUi('deposit_cleared_badge')}</span>
          </span>
        )}
      </td>
      <td className="py-3 px-4 align-middle whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${alumnus.currentStatus === 'Cleared Exam' ? 'bg-success-bg text-success-text' : alumnus.currentStatus === 'Employed' ? 'bg-info-bg text-info-text' : 'bg-warning-bg text-warning-text'}`}>
          {alumnus.currentStatus === 'Cleared Exam' && <CheckCircle2 size={13} className="shrink-0 text-success-text" aria-hidden="true" />}
          {alumnus.currentStatus === 'Employed' && <Briefcase size={13} className="shrink-0 text-info-text" aria-hidden="true" />}
          {alumnus.currentStatus === 'Higher Studies' && <GraduationCap size={13} className="shrink-0 text-warning-text" aria-hidden="true" />}
          <span>{alumnus.currentStatus}</span>
        </span>
      </td>
      <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
        {onDeleteAlumni && (
          <button
            type="button"
            onClick={() => onDeleteAlumni(alumnus.id)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-danger-text hover:border-danger hover:bg-danger-bg motion-safe:transition-colors"
            title={tManagerUi('remove_alumni_title', { name: alumnus.name })}
            aria-label={tManagerUi('remove_alumni_title', { name: alumnus.name })}
          >
            <Trash2 size={15} className="shrink-0 text-danger-text" aria-hidden="true" />
          </button>
        )}
      </td>
    </tr>
  );
}
