// DATA FLOW: PublicAuthSignInPage -> usePublicAuthIdempotencyKey -> keyRef (UUIDv4)
'use client';

import { useCallback, useRef } from 'react';

/**
 * Owns one random UUIDv4 idempotency key for the current, unchanged form intent.
 * Privacy boundary: never serializes, hashes, or retains credentials or form payloads.
 * Retry behavior: unchanged form reuses its key after failure; edits clear the key via RHF watch.
 */
export function usePublicAuthIdempotencyKey() {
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
