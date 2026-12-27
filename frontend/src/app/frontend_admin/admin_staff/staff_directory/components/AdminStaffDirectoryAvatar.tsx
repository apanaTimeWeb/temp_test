'use client';
// RESPONSIBILITY: Staff avatar thumbnail displaying private photoUrl with safe fallback to name initials.

import Image from 'next/image';
import { useEffect, useState } from 'react';

interface AdminStaffDirectoryAvatarProps {
  name: string;
  photoUrl?: string | null;
  sizeClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function AdminStaffDirectoryAvatar({
  name,
  photoUrl,
  sizeClass = 'h-9 w-9 text-xs',
}: AdminStaffDirectoryAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  useEffect(() => { setFailedUrl(null); }, [photoUrl]);
  const showImage = Boolean(photoUrl) && failedUrl !== photoUrl;

  return (
    <span className={`relative inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-subtle font-semibold text-primary-text`}>
      {showImage ? (
        <Image
          src={photoUrl!}
          alt={`${name} profile photo`}
          fill
          sizes="64px"
          unoptimized
          onError={() => setFailedUrl(photoUrl ?? null)}
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}
export default AdminStaffDirectoryAvatar;
