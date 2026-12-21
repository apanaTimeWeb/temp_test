// DATA FLOW: PublicAuthPasswordRecoveryPage -> usePublicAuthPasswordRecoveryIdempotencyKey -> keyRef (UUIDv4)
'use client';

import { useCallback, useRef } from 'react';

/** One cryptographically generated UUIDv4 key per unchanged recovery intent; no payload is stored. */
export function usePublicAuthPasswordRecoveryIdempotencyKey() {
  const keyRef = useRef<string | null>(null);

  const getKey = useCallback(async (): Promise<string> => {
    const cryptoApi = globalThis.crypto;
    if (!cryptoApi?.randomUUID) throw new Error('SECURE_REQUEST_KEY_UNAVAILABLE');
    if (!keyRef.current) keyRef.current = cryptoApi.randomUUID();
    return keyRef.current;
  }, []);

  const clearKey = useCallback(() => {
    keyRef.current = null;
  }, []);

  return { getKey, clearKey };
}
