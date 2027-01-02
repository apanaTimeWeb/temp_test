import { describe, expect, it } from 'vitest';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

describe('resolveSafeApiErrorMessage', () => {
  it('preserves actionable 409/400 backend conflict messages containing normal English words', () => {
    expect(
      resolveSafeApiErrorMessage(
        'Cannot collect payment on a date whose daily settlement is already APPROVED.',
        409,
        'Fallback message',
      ),
    ).toBe('Cannot collect payment on a date whose daily settlement is already APPROVED.');
    expect(
      resolveSafeApiErrorMessage(
        'Only the creator or an admin may delete this pending expense.',
        403,
        'Fallback message',
      ),
    ).toBe('Only the creator or an admin may delete this pending expense.');
    expect(
      resolveSafeApiErrorMessage(
        'Please select a valid shift before trying to update this record.',
        400,
        'Fallback message',
      ),
    ).toBe('Please select a valid shift before trying to update this record.');
  });

  it('blocks 500 errors, dotted codes (upper & lower), generic tokens, and SQL internals', () => {
    expect(resolveSafeApiErrorMessage('Database exploded', 500, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('MANAGER.ENQUIRIES.CONFLICT', 409, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('errors.manager_accounting_daily_settlement.alreadyApproved', 409, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('CONFLICT', 409, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('SELECT * FROM users violates unique constraint', 400, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('DELETE FROM public.admin_expenses WHERE id = 1', 400, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('UPDATE admin_members SET status = 1', 400, 'Fallback')).toBe('Fallback');
    expect(resolveSafeApiErrorMessage('', 400, 'Fallback')).toBe('Fallback');
  });
});
