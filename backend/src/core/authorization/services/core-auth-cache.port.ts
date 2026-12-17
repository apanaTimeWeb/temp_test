// RESPONSIBILITY: Cache port and Redis/In-Memory adapters for authorization & session verification.
// FLOW: CoreAuthorizationModule -> CoreAuthCachePort (RedisAuthCacheAdapter | InMemoryAuthCacheAdapter)

export const CORE_AUTH_CACHE = Symbol('CORE_AUTH_CACHE');

export interface CoreAuthCachePort {
  readonly isDistributed: boolean;
  getJson<T>(key: string): Promise<T | null>;
  setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  del(...keys: string[]): Promise<void>;
  delByPrefix(prefix: string): Promise<void>;
}

export interface RedisCacheClient {
  readonly status: string;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, expiryMode: 'EX', time: number): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  scan(
    cursor: string,
    matchToken: 'MATCH',
    pattern: string,
    countToken: 'COUNT',
    count: string,
  ): Promise<[string, string[]]>;
}

interface MemoryCacheEntry {
  readonly payload: string;
  readonly expiresAtMs: number;
}

const DEFAULT_MAX_MEMORY_ENTRIES = 10_000;

/**
 * Bounded in-memory TTL cache used when Redis is disabled (e.g., local Windows dev) or unavailable.
 */
export class InMemoryAuthCacheAdapter implements CoreAuthCachePort {
  readonly isDistributed = false;
  private readonly store = new Map<string, MemoryCacheEntry>();

  constructor(private readonly maxEntries = DEFAULT_MAX_MEMORY_ENTRIES) {}

  private pruneExpired(now: number): void {
    for (const [k, entry] of this.store.entries()) {
      if (entry.expiresAtMs <= now) {
        this.store.delete(k);
      }
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    try {
      return JSON.parse(entry.payload) as T;
    } catch {
      this.store.delete(key);
      return null;
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) return;
    const now = Date.now();
    if (this.store.size >= this.maxEntries) {
      this.pruneExpired(now);
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey !== undefined) {
          this.store.delete(oldestKey);
        }
      }
    }
    this.store.set(key, {
      payload: JSON.stringify(value),
      expiresAtMs: now + Math.floor(ttlSeconds * 1000),
    });
  }

  async del(...keys: string[]): Promise<void> {
    for (const key of keys) {
      this.store.delete(key);
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}

/**
 * Redis-backed authorization/session cache with SCAN-based prefix invalidation.
 */
export class RedisAuthCacheAdapter implements CoreAuthCachePort {
  readonly isDistributed = true;

  constructor(
    private readonly client: RedisCacheClient,
    private readonly namespace = 'libraryos:auth',
  ) {}

  private prefixKey(key: string): string {
    return `${this.namespace}:${key}`;
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (this.client.status !== 'ready') return null;
    try {
      const raw = await this.client.get(this.prefixKey(key));
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (this.client.status !== 'ready' || !Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      return;
    }
    try {
      await this.client.set(
        this.prefixKey(key),
        JSON.stringify(value),
        'EX',
        Math.max(1, Math.floor(ttlSeconds)),
      );
    } catch {
      // Cache write failure must never block authoritative PostgreSQL verification.
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (this.client.status !== 'ready' || keys.length === 0) return;
    try {
      await this.client.del(...keys.map((k) => this.prefixKey(k)));
    } catch {
      // Best-effort invalidation when Redis temporarily drops.
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    if (this.client.status !== 'ready') return;
    const matchPattern = `${this.prefixKey(prefix)}*`;
    try {
      let cursor = '0';
      do {
        const [nextCursor, batch] = await this.client.scan(
          cursor,
          'MATCH',
          matchPattern,
          'COUNT',
          '100',
        );
        cursor = nextCursor;
        if (Array.isArray(batch) && batch.length > 0) {
          await this.client.del(...batch);
        }
      } while (cursor !== '0');
    } catch {
      // Best-effort prefix invalidation when Redis temporarily drops.
    }
  }
}

export function createCoreAuthCacheAdapter(
  redisClient: RedisCacheClient | null | undefined,
  namespace = 'libraryos:auth',
): CoreAuthCachePort {
  if (redisClient && redisClient.status === 'ready') {
    return new RedisAuthCacheAdapter(redisClient, namespace);
  }
  return new InMemoryAuthCacheAdapter();
}
