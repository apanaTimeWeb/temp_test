'use client';
// RESPONSIBILITY: Hydrate, upload, and delete the authenticated Superadmin avatar stored on backend disk (platform/avatars/).
// FLOW: SuperadminLibrariesProfileAvatarCard -> useSuperadminLibrariesProfileConfigurationAvatar -> /api/v1/superadmin/libraries/profile/avatar

import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.query_keys';
import {
  deleteLibraryProfileAvatar,
  fetchLibraryProfileAvatarBlob,
  uploadLibraryProfileAvatar,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/api/superadmin_libraries_profile_configuration.api';
import {
  ProfileConfigurationRequestError,
  formatProfileConfigurationErrorTag,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationError';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const hasValidAvatarSignature = (bytes: Uint8Array, mimeType: string): boolean => {
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
      String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP'
    );
  }
  return false;
};

export function useSuperadminLibrariesProfileConfigurationAvatar(params: {
  hasAvatar: boolean;
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  setAvatarUploadMessage: (msg: string) => void;
  setProfileErrorMessage: (msg: string) => void;
}) {
  const { hasAvatar, tCopy, setAvatarUploadMessage, setProfileErrorMessage } = params;
  const queryClient = useQueryClient();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const replaceUrl = useCallback((next: string | null) => {
    setAvatarUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!hasAvatar) {
      replaceUrl(null);
      return;
    }
    const controller = new AbortController();
    fetchLibraryProfileAvatarBlob(controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        replaceUrl(blob ? URL.createObjectURL(blob) : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) replaceUrl(null);
      });
    return () => {
      controller.abort();
    };
  }, [hasAvatar, replaceUrl]);

  useEffect(() => {
    return () => {
      setAvatarUrl((prev) => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_INVALID_TYPE'));
      return;
    }
    if (file.size === 0) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_EMPTY'));
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_TOO_LARGE'));
      return;
    }
    const headerBytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!hasValidAvatarSignature(headerBytes, file.type)) {
      setProfileErrorMessage(tCopy('COPY.PROFILE_AVATAR_BAD_SIGNATURE'));
      return;
    }

    setIsUploading(true);
    setProfileErrorMessage('');
    setAvatarUploadMessage('');
    try {
      const res = await uploadLibraryProfileAvatar(file);
      if (!res.success) {
        throw new ProfileConfigurationRequestError(tCopy('COPY.PROFILE_AVATAR_UPLOAD_FAILED'), res.statusCode, res.errorCode);
      }
      replaceUrl(URL.createObjectURL(file));
      setAvatarUploadMessage(tCopy('COPY.PROFILE_AVATAR_UPLOAD_SUCCESS'));
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.all });
    } catch (err) {
      setProfileErrorMessage(`${tCopy('COPY.PROFILE_AVATAR_UPLOAD_FAILED')}${formatProfileConfigurationErrorTag(err)}`);
    } finally {
      setIsUploading(false);
    }
  }, [queryClient, replaceUrl, setAvatarUploadMessage, setProfileErrorMessage, tCopy]);

  const removeAvatar = useCallback(async () => {
    setIsRemoving(true);
    setProfileErrorMessage('');
    setAvatarUploadMessage('');
    try {
      const res = await deleteLibraryProfileAvatar();
      if (!res.success) {
        throw new ProfileConfigurationRequestError(tCopy('COPY.PROFILE_AVATAR_REMOVE_FAILED'), res.statusCode, res.errorCode);
      }
      replaceUrl(null);
      setAvatarUploadMessage(tCopy('COPY.PROFILE_AVATAR_REMOVE_SUCCESS'));
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS.all });
    } catch (err) {
      setProfileErrorMessage(`${tCopy('COPY.PROFILE_AVATAR_REMOVE_FAILED')}${formatProfileConfigurationErrorTag(err)}`);
    } finally {
      setIsRemoving(false);
    }
  }, [queryClient, replaceUrl, setAvatarUploadMessage, setProfileErrorMessage, tCopy]);

  return { avatarUrl, isUploading, isRemoving, uploadFile, removeAvatar };
}
