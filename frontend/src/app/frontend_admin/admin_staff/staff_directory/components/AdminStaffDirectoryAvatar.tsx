'use client';
// RESPONSIBILITY: Staff avatar thumbnail fetching private photoUrl with Bearer auth header and safe fallback to name initials.

import { getAuthToken } from '@/lib/auth';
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
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
    if (!photoUrl) {
      setBlobUrl(null);
      return;
    }
    if (photoUrl.startsWith('blob:') || photoUrl.startsWith('data:')) {
      setBlobUrl(photoUrl);
      return;
    }
    let active = true;
    let created: string | null = null;
    const token = getAuthToken('admin');
    fetch(photoUrl, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => {
        if (!res.ok) throw new Error('PHOTO_LOAD_FAILED');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      })
      .catch(() => {
        if (active) {
          setBlobUrl(null);
          setFailedUrl(photoUrl);
        }
      });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [photoUrl]);

  const showImage = Boolean(blobUrl) && failedUrl !== photoUrl;

  return (
    <span className={`relative inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-subtle font-semibold text-primary-text`}>
      {showImage ? (
        <Image
          src={blobUrl!}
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
