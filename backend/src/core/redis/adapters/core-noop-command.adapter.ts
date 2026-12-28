// RESPONSIBILITY: Bounded TTL-aware in-memory fallback command adapter when Redis is disabled or unavailable.
// Fails closed on XADD so durable outbox events remain PENDING instead of silently dropping as PUBLISHED.
import { ServiceUnavailableException } from '@nestjs/common';

import type { RedisLeaseCommandPort } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';

interface NoopEntry {
  value: string;
  expiresAtMs: number | null;
}

const MAX_STORE_SIZE = 10_000;

export class CoreNoopRedisCommandAdapter implements RedisLeaseCommandPort {
  private readonly store = new Map<string, NoopEntry>();

  private pruneIfNeeded(now: number): void {
    if (this.store.size < MAX_STORE_SIZE) return;
    for (const [k, entry] of this.store) {
      if (entry.expiresAtMs !== null && entry.expiresAtMs <= now) {
        this.store.delete(k);
      }
    }
    while (this.store.size >= MAX_STORE_SIZE) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
    }
  }

  private readActive(key: string, now: number): NoopEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAtMs !== null && entry.expiresAtMs <= now) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  private incrWithTtl(key: string, ttlMs: number, now: number): number {
    const existing = this.readActive(key, now);
    if (!existing) {
      this.pruneIfNeeded(now);
      this.store.set(key, { value: '1', expiresAtMs: ttlMs > 0 ? now + ttlMs : null });
      return 1;
    }
    const next = (Number.parseInt(existing.value, 10) || 0) + 1;
    existing.value = String(next);
    return next;
  }

  async sendCommand(command: readonly string[]): Promise<unknown> {
    const [rawName, ...args] = command;
    const name = (rawName ?? '').toUpperCase();
    const now = Date.now();

    if (name === 'SET') {
      const [key, value, ...flags] = args;
      if (!key) return null;
      const upperFlags = flags.map((f) => f.toUpperCase());
      const existing = this.readActive(key, now);
      if (upperFlags.includes('NX') && existing) return null;
      if (upperFlags.includes('XX') && !existing) return null;
      let expiresAtMs: number | null = null;
      for (let i = 0; i < upperFlags.length; i++) {
        if (upperFlags[i] === 'PX' && flags[i + 1] !== undefined) {
          const ms = Number.parseInt(flags[i + 1]!, 10);
          if (Number.isFinite(ms) && ms > 0) expiresAtMs = now + ms;
        } else if (upperFlags[i] === 'EX' && flags[i + 1] !== undefined) {
          const sec = Number.parseInt(flags[i + 1]!, 10);
          if (Number.isFinite(sec) && sec > 0) expiresAtMs = now + sec * 1000;
        }
      }
      this.pruneIfNeeded(now);
      this.store.set(key, { value: value ?? '', expiresAtMs });
      return 'OK';
    }

    if (name === 'GET') {
      const [key] = args;
      return key ? (this.readActive(key, now)?.value ?? null) : null;
    }

    if (name === 'DEL') {
      let removed = 0;
      for (const key of args) {
        if (this.store.delete(key)) removed += 1;
      }
      return removed;
    }

    if (name === 'EVAL') {
      const [script = '', numKeysRaw = '0', ...rest] = args;
      const numKeys = Number.parseInt(numKeysRaw, 10);
      if (numKeys === 1 && script.includes('DEL')) {
        const [key, token] = rest;
        if (!key || token === undefined) return 0;
        const entry = this.readActive(key, now);
        if (entry && entry.value === token) {
          this.store.delete(key);
          return 1;
        }
        return 0;
      }
      if (numKeys === 1 && script.includes('INCR') && script.includes('PEXPIRE')) {
        const [key, windowMsRaw, limitRaw] = rest;
        const windowMs = Number.parseInt(windowMsRaw ?? '0', 10);
        const limit = Number.parseInt(limitRaw ?? '0', 10);
        if (!key || !Number.isFinite(limit) || limit < 1) return 0;
        const count = this.incrWithTtl(key, windowMs, now);
        return count > limit ? 0 : 1;
      }
      if (numKeys === 2 && script.includes('INCR') && script.includes('PEXPIRE')) {
        const [keyA, keyB, windowMsRaw, limitARaw, limitBRaw] = rest;
        const windowMs = Number.parseInt(windowMsRaw ?? '0', 10);
        const limitA = Number.parseInt(limitARaw ?? '0', 10);
        const limitB = Number.parseInt(limitBRaw ?? '0', 10);
        if (!keyA || !keyB || !Number.isFinite(limitA) || !Number.isFinite(limitB)) return 0;
        const countA = this.incrWithTtl(keyA, windowMs, now);
        const countB = this.incrWithTtl(keyB, windowMs, now);
        return countA > limitA || countB > limitB ? 0 : 1;
      }
      throw new ServiceUnavailableException({
        errorCode: 'REDIS.COMMAND.UNSUPPORTED_IN_NOOP',
        message: 'Redis command is unsupported in the in-memory fallback adapter.',
      });
    }

    if (name === 'XADD') {
      throw new ServiceUnavailableException({
        errorCode: 'REDIS.STREAM.UNAVAILABLE',
        message: 'Redis streams are unavailable in the in-memory fallback adapter.',
      });
    }

    return null;
  }
}
