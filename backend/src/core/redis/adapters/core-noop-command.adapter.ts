// RESPONSIBILITY: In-memory fallback command adapter when Redis is disabled or unavailable.
import type { RedisLeaseCommandPort } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';

export class CoreNoopRedisCommandAdapter implements RedisLeaseCommandPort {
  private readonly store = new Map<string, string>();
  private streamSeq = 0;

  async sendCommand(command: readonly string[]): Promise<unknown> {
    const [name, ...args] = command;
    if (name === 'SET') {
      const [key, value, ...flags] = args;
      if (flags.includes('NX') && this.store.has(key)) {
        return null;
      }
      this.store.set(key, value ?? '');
      return 'OK';
    }
    if (name === 'EVAL') {
      return 1;
    }
    if (name === 'XADD') {
      this.streamSeq += 1;
      return `${Date.now()}-${this.streamSeq}`;
    }
    return null;
  }
}
