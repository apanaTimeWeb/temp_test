'use client';

import { ManagerMembersDirectoryAvatar } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryAvatar';
import { ManagerMembersDirectoryDocLightbox } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryDocLightbox';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { maskManagerMemberPhone } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryPrivacy';
import {
Armchair,
Calendar,
CheckCircle2,
Clock,
ExternalLink,
FileText,
GraduationCap,
MessageCircle,
Phone,
ShieldCheck,
X,
ZoomIn
} from 'lucide-react';
import { useEffect,useState } from 'react';

export interface ManagerMembersDirectoryPhotoKycModalProps {
  isOpen: boolean;
  member: ManagerMembersDirectoryRecord | null;
  onClose: () => void;
  onViewFullProfile: (memberId: string) => void;
  onQuickWhatsApp?: (member: ManagerMembersDirectoryRecord) => void;
}

export function ManagerMembersDirectoryPhotoKycModal({
  isOpen,
  member,
  onClose,
  onViewFullProfile,
  onQuickWhatsApp,
}: ManagerMembersDirectoryPhotoKycModalProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [hasLoadedPhoto, setHasLoadedPhoto] = useState(false);
  const [selectedDocPreview, setSelectedDocPreview] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) {
          setIsZoomed(false);
        } else if (selectedDocPreview) {
          setSelectedDocPreview(null);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isZoomed, selectedDocPreview, onClose]);

  if (!isOpen || !member) return null;

  const initials = member.name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'MB';
  const documents = member.documents ?? [];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kyc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog max-h-[90vh] flex flex-col space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-subtle text-primary-text flex items-center justify-center">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="kyc-modal-title" className="text-base font-bold text-primary-text">
                  {member.name}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface font-semibold text-primary-text border border-border" title={member.id}>
                  {member.smartId?.trim() || (member.id.length > 16 ? `${member.id.slice(0, 8)}…` : member.id)}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    member.status === 'Active'
                      ? 'bg-success-bg text-success-text'
                      : 'bg-danger-bg text-danger-text'
                  }`}
                >
                  {member.status}
                </span>
              </div>
              <p className="text-xs text-text-secondary">Student Identity &amp; KYC Card</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-primary-text motion-safe:transition-colors p-1 rounded-lg hover:bg-surface-hover"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-1 text-xs">
          {/* Top Row: Photo & Essential Info */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 p-4 rounded-xl bg-surface border border-border">
            {/* Student Photo Column */}
            <div className="sm:col-span-5 flex flex-col items-center justify-center text-center space-y-2">
              <div
                className="relative group w-32 h-36 rounded-xl border-2 border-primary overflow-hidden shadow-sm bg-primary-subtle flex items-center justify-center cursor-pointer"
                onClick={() => setIsZoomed(true)}
                title="Click to View Pass"
              >
                <ManagerMembersDirectoryAvatar
                  photoUrl={member.photoUrl}
                  name={member.name}
                  sizePx={144}
                  onStatusChange={setHasLoadedPhoto}
                  fallback={<span className="text-3xl font-black text-primary-text tracking-wider">{initials}</span>}
                />
                <div className="absolute inset-0 bg-page/80 opacity-0 group-hover:opacity-100 flex items-center justify-center motion-safe:transition-opacity text-text-primary gap-1 font-semibold text-xs">
                  <ZoomIn size={14} /> Zoom
                </div>
              </div>
              {hasLoadedPhoto ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg px-2 py-0.5 rounded-full">
                  <CheckCircle2 size={12} /> Photo Uploaded
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning-text bg-warning-bg px-2 py-0.5 rounded-full">
                  No Photo Uploaded
                </span>
              )}
            </div>

            {/* Quick Desk Parameters */}
            <div className="sm:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between py-1 border-b border-border">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <Armchair size={14} /> Assigned Seat:
                </span>
                <span className="font-bold text-primary-text font-mono text-sm bg-primary-subtle px-2 py-0.5 rounded">
                  {member.seat || 'General Study'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-border">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <Clock size={14} /> Shift Timing:
                </span>
                <span className="font-semibold text-primary-text">
                  {member.shift || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-border">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <GraduationCap size={14} /> Target Exam:
                </span>
                <span className="font-semibold text-primary-text">
                  {member.preparationFor || member.department || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-border">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <Phone size={14} /> Student Contact:
                </span>
                <span className="font-mono text-primary-text font-semibold">
                  {maskManagerMemberPhone(member.phone)}
                </span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-text-secondary flex items-center gap-1.5">
                  <Calendar size={14} /> Plan Expiry:
                </span>
                <span className="font-semibold text-primary-text">
                  {member.expiryDate || '—'} ({member.type} Plan)
                </span>
              </div>
            </div>
          </div>

          {/* KYC Documents Section */}
          <div className="space-y-2">
            <h3 className="font-bold flex items-center gap-1.5 text-xs uppercase tracking-wider text-text-secondary">
              <FileText size={14} className="text-primary-text" /> KYC Documents ({documents.length} Attached)
            </h3>
            {documents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-3 rounded-xl border border-border bg-card flex items-center justify-between hover:border-primary motion-safe:transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center text-primary-text shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-primary-text truncate">{doc.type}</p>
                        <p className="text-xs text-text-secondary truncate">{doc.number ?? doc.fileName} · {doc.status}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDocPreview(`${doc.type} (${doc.number ?? doc.fileName})`)}
                      className="px-2 py-1 rounded-lg border border-border hover:bg-surface text-text-secondary hover:text-primary-text motion-safe:transition-colors shrink-0"
                    >
                      Preview
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary rounded-xl border border-dashed border-border bg-surface p-4 text-center">
                No KYC documents uploaded yet.
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 shrink-0">
          <div className="flex items-center gap-2">
            {onQuickWhatsApp && (
              <button
                type="button"
                onClick={() => onQuickWhatsApp(member)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-success-bg text-success border border-success hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer"
              >
                <MessageCircle size={14} /> Send WhatsApp
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-primary bg-primary-subtle text-primary-text hover:text-on-primary hover:bg-primary motion-safe:transition-all cursor-pointer">
              Close
            </button>
            <button
              type="button"
              onClick={() => { onClose(); onViewFullProfile(member.id); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-md motion-safe:transition-all cursor-pointer"
            >
              <ExternalLink size={13} /> View Full Profile
            </button>
          </div>
        </div>
      </div>

      {/* Lightboxes */}
      <ManagerMembersDirectoryDocLightbox
        isZoomed={isZoomed} setIsZoomed={setIsZoomed} selectedDocPreview={selectedDocPreview} setSelectedDocPreview={setSelectedDocPreview}
        photoUrl={member.photoUrl ?? undefined} memberName={member.name} memberId={member.smartId?.trim() || member.id} memberJoinDate={member.joinDate}
      />
    </div>
  );
}
