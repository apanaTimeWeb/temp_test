'use client';
// RESPONSIBILITY: Renders an authenticated private student photo with initials fallback across ID card templates.

import { useAuthenticatedImageUrl } from '@/lib/use_authenticated_image_url';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export function ManagerMembersIdCardPhoto({
  src,
  alt,
  initials,
}: {
  src?: string | null;
  alt: string;
  initials: string;
}) {
  const resolvedUrl = useAuthenticatedImageUrl(src, 'manager');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedUrl]);

  if (!resolvedUrl || failed) {
    return <>{initials}</>;
  }

  return (
    <Image
      src={resolvedUrl}
      alt={alt}
      width={96}
      height={96}
      unoptimized
      className="w-full h-full object-cover rounded-[inherit]"
      onError={() => setFailed(true)}
    />
  );
}
