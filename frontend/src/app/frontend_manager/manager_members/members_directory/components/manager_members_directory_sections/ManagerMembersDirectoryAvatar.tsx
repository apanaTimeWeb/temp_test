'use client';
// RESPONSIBILITY: Renders an authenticated student avatar in Manager Members Directory with initials fallback.

import { useAuthenticatedImageUrl } from '@/lib/use_authenticated_image_url';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export function ManagerMembersDirectoryAvatar({
  photoUrl,
  name,
  sizePx,
  fallback,
  onStatusChange,
  imgClassName = 'w-full h-full object-cover',
}: {
  photoUrl?: string | null;
  name: string;
  sizePx: number;
  fallback: React.ReactNode;
  onStatusChange?: (loaded: boolean) => void;
  imgClassName?: string;
}) {
  const resolved = useAuthenticatedImageUrl(photoUrl, 'manager');
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [resolved]);
  const showImg = Boolean(resolved && !failed);
  useEffect(() => { onStatusChange?.(showImg); }, [showImg, onStatusChange]);

  if (!showImg || !resolved) return <>{fallback}</>;
  return (
    <Image
      src={resolved}
      alt={name}
      width={sizePx}
      height={sizePx}
      unoptimized
      className={imgClassName}
      onError={() => setFailed(true)}
    />
  );
}
