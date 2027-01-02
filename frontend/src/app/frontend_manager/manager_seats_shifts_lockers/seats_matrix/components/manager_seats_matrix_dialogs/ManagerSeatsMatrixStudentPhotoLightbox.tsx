'use client';

import { useAuthenticatedImageUrl } from '@/lib/use_authenticated_image_url';
import Image from 'next/image';

interface ManagerSeatsMatrixStudentPhotoLightboxProps {
  photoUrl?: string;
  studentName: string;
  smartId: string;
  onClose: () => void;
}

/** Zoomed student photo lightbox modal overlay for seat profile inspection. */
export function ManagerSeatsMatrixStudentPhotoLightbox({
  photoUrl,
  studentName,
  smartId,
  onClose,
}: ManagerSeatsMatrixStudentPhotoLightboxProps) {
  const resolvedPhotoUrl = useAuthenticatedImageUrl(photoUrl, 'manager');
  const initials = studentName.split(' ').filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '—';
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-page/80 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-sm w-full p-3.5 bg-card rounded-2xl border border-border shadow-2xl text-center space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative w-full h-72 rounded-xl overflow-hidden bg-primary-subtle flex items-center justify-center">
          {resolvedPhotoUrl ? (
            <Image src={resolvedPhotoUrl} alt={studentName} fill unoptimized sizes="384px" className="object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-text-primary">
              <span className="text-4xl font-black tracking-wider">{initials}</span>
              <span className="text-xs text-text-secondary font-medium">No profile photo uploaded</span>
            </div>
          )}
        </div>
        <div className="flex justify-between items-center px-1">
          <div>
            <span className="font-bold text-xs text-text-primary block text-left">{studentName}</span>
            <span className="font-mono text-xs text-text-secondary block text-left">{smartId}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 min-h-11 rounded-lg border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
