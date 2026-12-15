'use client';

import { FileText, X } from 'lucide-react';
import Image from 'next/image';

export interface ManagerMembersDirectoryDocLightboxProps {
  isZoomed: boolean;
  setIsZoomed: (val: boolean) => void;
  selectedDocPreview: string | null;
  setSelectedDocPreview: (val: string | null) => void;
  photoUrl?: string;
  memberName: string;
  memberId: string;
  memberJoinDate: string;
}

export function ManagerMembersDirectoryDocLightbox({
  isZoomed,
  setIsZoomed,
  selectedDocPreview,
  setSelectedDocPreview,
  photoUrl,
  memberName,
  memberId,
  memberJoinDate,
}: ManagerMembersDirectoryDocLightboxProps) {
  const initials = memberName.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'MB';
  return (
    <>
      {isZoomed && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-overlay-backdrop p-4"
          onClick={() => setIsZoomed(false)}
        >
          <div
            className="relative max-w-md w-full p-2 bg-card rounded-2xl border border-border shadow-2xl text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full h-80 overflow-hidden rounded-xl bg-primary-subtle flex items-center justify-center">
              {photoUrl ? (
                <Image src={photoUrl} alt={memberName} fill unoptimized className="object-cover" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-primary">
                  <span className="text-5xl font-black tracking-wider">{initials}</span>
                  <span className="text-xs text-text-secondary font-medium">No profile photo uploaded</span>
                </div>
              )}
            </div>
            <div className="flex justify-between items-center px-2">
              <span className="font-bold text-sm text-primary">
                {memberName} ({memberId})
              </span>
              <button
                type="button"
                onClick={() => setIsZoomed(false)}
                className="text-xs px-2.5 py-1 rounded-lg border border-border text-text-secondary hover:text-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedDocPreview && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-overlay-backdrop p-4"
          onClick={() => setSelectedDocPreview(null)}
        >
          <div
            className="relative max-w-lg w-full p-6 bg-card rounded-2xl border border-border shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="font-bold text-sm text-primary">{selectedDocPreview}</span>
              <button
                type="button"
                onClick={() => setSelectedDocPreview(null)}
                className="text-text-secondary hover:text-primary"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-48 rounded-xl bg-surface-zebra border border-dashed border-border flex flex-col items-center justify-center text-center p-4">
              <FileText size={36} className="text-primary mb-2" />
              <p className="text-xs font-semibold text-primary">Verified Official Identity Proof Attached</p>
              <p className="text-micro text-text-secondary mt-1">Uploaded during admission on {memberJoinDate}</p>
            </div>
            <div className="text-right">
              <button
                type="button"
                onClick={() => setSelectedDocPreview(null)}
                className="mgr-btn-primary mgr-btn-sm text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

