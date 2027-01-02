'use client';

import { ManagerSeatsMatrixStudentPhotoLightbox } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixStudentPhotoLightbox';
import { ManagerSeatsMatrixStudentProfileBento } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixStudentProfileBento';
import { MANAGER_SEATS_MATRIX_ROUTES } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import type { RegisteredStudentCandidate, SeatData, SeatMatrixBranchShift } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { CheckCircle2, ExternalLink, GraduationCap, MessageCircle, ShieldCheck, X, ZoomIn } from 'lucide-react';
import { formatTime12h } from '@/lib/format_time_12h';
import { useAuthenticatedImageUrl } from '@/lib/use_authenticated_image_url';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export interface ManagerSeatsMatrixStudentProfileModalProps {
  isOpen: boolean;
  seat: SeatData | null;
  candidates?: RegisteredStudentCandidate[];
  shifts?: SeatMatrixBranchShift[];
  defaultCountryCode?: string;
  onClose: () => void;
  onNavigateToDirectory?: (smartId: string) => void;
}

function buildWhatsappPhone(raw: string, defaultCountryCode?: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  const countryCode = (defaultCountryCode ?? '').replace(/\D/g, '');
  if (digits.length === 10 && countryCode) {
    const combined = `${countryCode}${digits}`;
    return combined.length <= 15 ? combined : null;
  }
  return digits;
}

export function ManagerSeatsMatrixStudentProfileModal({
  isOpen,
  seat,
  candidates = [],
  shifts = [],
  defaultCountryCode,
  onClose,
  onNavigateToDirectory,
}: ManagerSeatsMatrixStudentProfileModalProps) {
  const [isZoomed, setIsZoomed] = useState(false);

  useModalScrollLock(Boolean(isOpen && seat && seat.student));

  const matchedCandidateForPhoto = isOpen && seat?.student
    ? candidates.find(
        (c) =>
          c.name.toLowerCase() === seat.student!.toLowerCase() ||
          (seat.smartId && c.smartId.toLowerCase() === seat.smartId.toLowerCase()),
      )
    : undefined;
  const resolvedPhotoUrl = useAuthenticatedImageUrl(matchedCandidateForPhoto?.photoUrl, 'manager');

  useEffect(() => {
    if (!isOpen) {
      setIsZoomed(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) setIsZoomed(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isZoomed, onClose]);

  if (!isOpen || !seat || !seat.student) return null;

  const studentName = seat.student;
  const smartId = seat.smartId?.trim() || '—';
  const seatId = seat.id;
  const shift = seat.shift?.trim() || '—';
  const expiry = seat.expiry?.trim() || '—';
  const isExpiring = seat.status === 'expiring';
  const statusLabel = isExpiring ? 'Expiring Soon' : 'Active Member';

  const candidate = candidates.find(
    (c) =>
      c.name.toLowerCase() === studentName.toLowerCase() ||
      (seat.smartId && c.smartId.toLowerCase() === seat.smartId.toLowerCase()),
  );

  const gender = candidate?.gender || seat.studentGender || '—';
  const targetExam = candidate?.exam?.trim() || '—';
  const matchedShift = shift !== '—'
    ? shifts.find((sh) => sh.name.trim().toLowerCase() === shift.toLowerCase())
    : undefined;
  const shiftDisplay =
    matchedShift?.startTime && matchedShift?.endTime
      ? `${formatTime12h(matchedShift.startTime)} – ${formatTime12h(matchedShift.endTime)}`
      : shift !== '—'
        ? (shift.toLowerCase().includes('shift') ? shift : `${shift} Shift`)
        : '—';

  const rawPhone = (candidate?.phone ?? '').replace(/\D/g, '');
  const waPhone = buildWhatsappPhone(rawPhone, defaultCountryCode);
  const maskedPhone = rawPhone.length >= 5 ? `${rawPhone.slice(0, 2)}••• ••${rawPhone.slice(-3)}` : '—';

  const photoUrl = candidate?.photoUrl;
  const initials = studentName.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '—';

  return (
    <>
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-profile-card-title"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg sm:max-w-xl rounded-3xl border border-border bg-card shadow-2xl overflow-hidden my-auto motion-safe:transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative p-5 sm:p-6 bg-primary-subtle border-b border-border">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-border text-xs font-semibold text-text-secondary shadow-sm">
                <ShieldCheck size={13} className="text-text-primary" />
                <span>Library Pass</span>
                <span className="text-border">•</span>
                <span className="font-mono text-text-primary font-bold">{smartId}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${isExpiring ? 'bg-warning-bg text-warning-text border border-warning' : 'bg-success-bg text-success-text border border-success'}`}>
                  {statusLabel}
                </span>
                <button type="button" onClick={onClose} className="min-w-11 min-h-11 inline-flex items-center justify-center rounded-full text-text-secondary hover:text-text-primary hover:bg-card motion-safe:transition-colors cursor-pointer" aria-label="Close dialog">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                className="relative group w-20 h-22 sm:w-22 sm:h-24 rounded-2xl border-2 border-primary overflow-hidden shadow-md bg-primary-subtle shrink-0 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => setIsZoomed(true)}
                aria-label={`Zoom photo of ${studentName}`}
              >
                {resolvedPhotoUrl ? (
                  <Image src={resolvedPhotoUrl} alt={studentName} fill unoptimized sizes="96px" className="object-cover group-hover:scale-105 motion-safe:transition-transform motion-safe:duration-200" />
                ) : (
                  <span className="text-xl font-black text-text-primary tracking-wider">{initials}</span>
                )}
                <span className="absolute inset-0 bg-page/80 opacity-0 group-hover:opacity-100 flex items-center justify-center motion-safe:transition-opacity text-on-primary text-xs font-semibold gap-1">
                  <ZoomIn size={13} /> Zoom
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 id="student-profile-card-title" className="text-lg sm:text-xl font-black text-text-primary tracking-tight truncate">{studentName}</h2>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg px-2 py-0.5 rounded-full shrink-0 border border-success">
                    <CheckCircle2 size={11} /> Active
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-text-secondary mt-1">
                  <GraduationCap size={14} className="text-text-primary shrink-0" />
                  <span className="font-semibold text-text-primary truncate">{targetExam}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-text-secondary mt-1.5 font-mono">
                  <span>Gender: <strong className="text-text-primary font-sans">{gender}</strong></span>
                  <span>•</span>
                  <span>Contact: <strong className="text-text-primary">{maskedPhone}</strong></span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <ManagerSeatsMatrixStudentProfileBento
              seatId={seatId}
              wing={seat.wing}
              shift={shift}
              shiftDisplay={shiftDisplay}
              expiry={expiry}
              isExpiring={isExpiring}
              maskedPhone={maskedPhone}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
              {waPhone ? (
                <a
                  href={`https://wa.me/${waPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordManualWhatsappDispatch({ recipientPhone: waPhone, messageContent: `Seat ${seatId} student contact initiated`, messageType: 'notice' })}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl text-xs font-bold bg-success-bg text-success-text border border-success hover:opacity-90 motion-safe:transition-all cursor-pointer"
                >
                  <MessageCircle size={14} /> Send WhatsApp
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl text-xs font-semibold bg-surface text-text-disabled border border-border">
                  <MessageCircle size={14} /> Phone Not Available
                </span>
              )}

              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="px-4 min-h-11 text-xs font-semibold rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer">
                  Close
                </button>
                {smartId !== '—' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onNavigateToDirectory) onNavigateToDirectory(smartId);
                      else window.location.href = MANAGER_SEATS_MATRIX_ROUTES.STUDENTS_FILTER_BY_SMART_ID(smartId);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all cursor-pointer"
                  >
                    <ExternalLink size={13} /> View in Directory
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isZoomed && (
        <ManagerSeatsMatrixStudentPhotoLightbox photoUrl={photoUrl} studentName={studentName} smartId={smartId} onClose={() => setIsZoomed(false)} />
      )}
    </>
  );
}
