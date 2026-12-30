'use client';
// RESPONSIBILITY: Fetch private authenticated /api/v1/* image URLs with Bearer token into revocable object URLs.
import { getAuthToken, type AuthRole } from '@/lib/auth';
import { useEffect, useState } from 'react';

export function useAuthenticatedImageUrl(photoUrl: string | null | undefined, role: AuthRole): string | null {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photoUrl) {
      setBlobUrl(null);
      return;
    }
    if (photoUrl.startsWith('blob:') || photoUrl.startsWith('data:') || !photoUrl.startsWith('/api/')) {
      setBlobUrl(photoUrl);
      return;
    }
    let active = true;
    let created: string | null = null;
    const token = getAuthToken(role);
    fetch(photoUrl, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => {
        if (!res.ok) throw new Error('AUTH_IMAGE_LOAD_FAILED');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      })
      .catch(() => {
        if (active) setBlobUrl(null);
      });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [photoUrl, role]);

  return blobUrl;
}
