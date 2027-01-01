'use client';
// RESPONSIBILITY: Renders an authenticated student avatar in Admin Members Directory with initials fallback.

import { useAuthenticatedImageUrl } from '@/lib/use_authenticated_image_url';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export function AdminMembersDirectoryAvatar({
  photoUrl,
  name,
  sizePx,
  className,
}: {
  photoUrl?: string | null;
  name: string;
  sizePx: number;
  className: string;
}) {
  const resolved = useAuthenticatedImageUrl(photoUrl, 'admin');
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [resolved]);
  const initials = name.trim().split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'ST';

  if (resolved && !failed) {
    return (
      <Image
        src={resolved}
        alt={name}
        width={sizePx}
        height={sizePx}
        unoptimized
        className={`${className} object-cover`}
        onError={() => setFailed(true)}
      />
    );
  }
  return <span className={className}>{initials}</span>;
}
