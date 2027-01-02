import { describe, expect, it } from 'vitest';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

describe('resolveSafeApiErrorMessage', () => {
  it('preserves actionable 409/400 backend conflict messages', () => {
    expect(
      resolveSafeApiErrorMessage(
        'Cannot collect payment on a date whose daily settlement is already APPROVED.',
        409,
        'Fallback message',
      ),
    ).toBe('Cannot collect payment on a date whose daily settlement is already APPROVED.');
  });

  it('blocks 500 errors, dotted codes, generic tokens, and SQL internals', () => {
    expect(resolveSafeApiErrorMessage('Database exploded', 500, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('MANAGER.ENQUIRIES.CONFLICT', 409, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('CONFLICT', 409, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('SELECT * FROM users violates constraint', 400, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('', 400, 'Fallback')).toBe('Fallback');
  });
});
