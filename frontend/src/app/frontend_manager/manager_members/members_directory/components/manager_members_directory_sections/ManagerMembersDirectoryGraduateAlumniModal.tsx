'use client';

import { ManagerMembersDirectoryDepositClearanceCard } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryDepositClearanceCard';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { formatDirectoryIstIsoDate } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import {
  checkMemberDepositSettlement,
  type MemberDepositSettlementInfo,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDepositSettlement';
import { maskManagerMemberPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryPrivacy';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Armchair, Award, Calendar, Check, Clock, GraduationCap, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerGraduateAlumniDetails {
  exam: string;
  designation: string;
  currentStatus: 'Cleared Exam' | 'Employed' | 'Higher Studies' | 'Relocated' | 'Other';
  duration: string;
  testimonial: string;
  leftDate: string;
  releaseSeat: boolean;
  depositSettlementStatus: 'Refunded' | 'Settled' | 'Held' | 'No Deposit';
  depositAmount?: number;
}

export interface ManagerMembersDirectoryGraduateAlumniModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: ManagerMembersDirectoryRecord | null;
  onGraduate: (member: ManagerMembersDirectoryRecord, details: ManagerGraduateAlumniDetails) => void;
}

export function ManagerMembersDirectoryGraduateAlumniModal({
  isOpen,
  onClose,
  member,
  onGraduate,
}: ManagerMembersDirectoryGraduateAlumniModalProps) {
  useModalScrollLock(isOpen);
  const todayIst = formatDirectoryIstIsoDate();
  const [exam, setExam] = useState('');
  const [designation, setDesignation] = useState('');
  const [currentStatus, setCurrentStatus] = useState<ManagerGraduateAlumniDetails['currentStatus']>('Cleared Exam');
  const [duration, setDuration] = useState('12 Months');
  const [leftDate, setLeftDate] = useState(() => formatDirectoryIstIsoDate());
  const [testimonial, setTestimonial] = useState('');
  const [releaseSeat, setReleaseSeat] = useState(true);
  const [depositInfo, setDepositInfo] = useState<MemberDepositSettlementInfo>({ hasHeldDeposit: false, amount: 0, status: 'No Deposit' });
  const [depositAction, setDepositAction] = useState<'refund_now' | 'leave_held'>('refund_now');

  useEffect(() => {
    if (member) {
      setExam(member.preparationFor || '');
      setReleaseSeat(Boolean(member.seat || member.locker));
      setDesignation('');
      setTestimonial('');
      setLeftDate(formatDirectoryIstIsoDate());
      const dep = checkMemberDepositSettlement(member);
      setDepositInfo(dep);
      setDepositAction('refund_now');
    }
  }, [member]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !member) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam.trim()) {
      toast.error('Qualified Exam or Achievement is required.', { id: 'manager-members-graduate-exam-req' });
      return;
    }

    const depositSettlementStatus = depositInfo.hasHeldDeposit
      ? depositAction === 'refund_now'
        ? 'Refunded'
        : 'Held'
      : depositInfo.status === 'Refunded'
      ? 'Refunded'
      : 'No Deposit';

    onGraduate(member, {
      exam: exam.trim(),
      designation: designation.trim(),
      currentStatus,
      duration: duration.trim() || '12 Months',
      testimonial: testimonial.trim(),
      leftDate,
      releaseSeat,
      depositSettlementStatus,
      depositAmount: depositInfo.hasHeldDeposit ? depositInfo.amount : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" role="dialog" aria-modal="true" aria-labelledby="graduate-alumni-title">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center"><GraduationCap size={22} aria-hidden="true" /></div>
            <div>
              <h3 id="graduate-alumni-title" className="text-base font-bold text-primary-text">Graduate Member to Alumni</h3>
              <p className="text-xs text-text-secondary">Transition student to the alumni network and record their success</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-primary-text rounded-lg hover:bg-surface-zebra motion-safe:transition-colors cursor-pointer">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-zebra border border-border flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-primary-text block text-sm">{member.name}</span>
            <span className="text-text-secondary">ID: {member.smartId?.trim() || member.id} · Phone: {maskManagerMemberPhone(member.phone)}</span>
          </div>
          <div className="text-right">
            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text mb-0.5">
              {member.seat ? `Seat ${member.seat}` : 'General / No Seat'}
            </span>
            <span className="text-text-secondary block text-xs">{member.type} Plan</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="alumni-exam" className="block text-xs font-semibold text-text-secondary mb-1">Target / Qualified Exam *</label>
              <div className="relative">
                <Award size={15} className="absolute left-3 top-2.5 text-text-secondary" />
                <input name="alumni_exam" maxLength={100} id="alumni-exam" type="text" required placeholder="e.g. UPSC CSE, SBI PO, NEET, CA" value={exam} onChange={(e) => setExam(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </div>
            </div>
            <div>
              <label htmlFor="alumni-designation" className="block text-xs font-semibold text-text-secondary mb-1">Designation / Rank / Outcome</label>
              <input name="alumni_designation" maxLength={100} id="alumni-designation" type="text" placeholder="e.g. AIR 142 (IAS), Officer (Scale I)" value={designation} onChange={(e) => setDesignation(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="alumni-status" className="block text-xs font-semibold text-text-secondary mb-1">Current Status</label>
              <select name="alumni_status" id="alumni-status" value={currentStatus} onChange={(e) => setCurrentStatus(e.target.value as ManagerGraduateAlumniDetails['currentStatus'])} className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring">
                <option value="Cleared Exam">Cleared Exam</option>
                <option value="Employed">Employed</option>
                <option value="Higher Studies">Higher Studies</option>
                <option value="Relocated">Relocated</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="alumni-duration" className="block text-xs font-semibold text-text-secondary mb-1">Study Duration</label>
              <div className="relative">
                <Clock size={14} className="absolute left-3 top-2.5 text-text-secondary" />
                <input name="alumni_duration" id="alumni-duration" maxLength={50} type="text" placeholder="e.g. 14 Months" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </div>
            </div>
            <div>
              <label htmlFor="alumni-leftDate" className="block text-xs font-semibold text-text-secondary mb-1">Graduation Date</label>
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-2.5 text-text-secondary" />
                <input name="alumni_leftdate" id="alumni-leftDate" type="date" max={todayIst} value={leftDate} onChange={(e) => setLeftDate(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="alumni-testimonial" className="block text-xs font-semibold text-text-secondary mb-1">Testimonial / Success Quote (Optional)</label>
            <textarea name="alumni_testimonial" maxLength={1000} id="alumni-testimonial" rows={2} placeholder="e.g. The silent AC library and high-speed wifi were essential to my daily consistency." value={testimonial} onChange={(e) => setTestimonial(e.target.value)} className="w-full p-2.5 text-xs rounded-xl border border-border bg-input text-primary-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-none" />
          </div>

          {(member.seat || member.locker) && (
            <div className="p-3 rounded-xl bg-primary-subtle border border-primary flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Armchair size={16} className="text-primary-text shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-xs font-semibold text-text-primary block">
                    {member.seat
                      ? `Vacate Assigned Seat ${member.seat}${member.locker ? ` & Locker ${member.locker}` : ''}`
                      : `Vacate Assigned Locker ${member.locker}`}
                  </span>
                  <span className="text-xs text-text-secondary block">Frees up assigned inventory for new admissions</span>
                </div>
              </div>
              <input type="checkbox" id="release-seat-checkbox" name="releaseSeat" checked={releaseSeat} onChange={(e) => setReleaseSeat(e.target.checked)} className="w-5 h-5 rounded text-primary-text focus:ring-focus-ring cursor-pointer" />
            </div>
          )}

          <ManagerMembersDirectoryDepositClearanceCard
            member={member}
            depositInfo={depositInfo}
            depositAction={depositAction}
            setDepositAction={setDepositAction}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border shrink-0">
            <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center px-4 py-2 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-primary-text hover:bg-surface-zebra motion-safe:transition-colors cursor-pointer">Cancel</button>
            <button type="submit" className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary hover:bg-primary-hover text-on-primary shadow-sm motion-safe:transition-colors cursor-pointer">
              <Check size={14} />
              <span>Graduate to Alumni</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerMembersDirectoryGraduateAlumniModal;
