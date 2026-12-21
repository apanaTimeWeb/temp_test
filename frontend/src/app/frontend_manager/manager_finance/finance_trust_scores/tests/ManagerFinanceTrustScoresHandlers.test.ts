import {
  exportManagerTrustScoresReport,
  fetchManagerTrustScoreById,
  fetchManagerTrustScores,
} from '@/app/frontend_manager/manager_finance/finance_trust_scores/api/manager_finance_trust_scores.api';
import { createManagerFinanceTrustScoresHandlers } from '@/app/frontend_manager/manager_finance/finance_trust_scores/mocks/manager_finance_trust_scores_handlers/ManagerFinanceTrustScoresHandlers';
import { sanitizeManagerTrustScoresCsvCell } from '@/app/frontend_manager/manager_finance/finance_trust_scores/utils/ManagerFinanceTrustScoresCsv';
import { resolveTrustScoresErrorKey } from '@/app/frontend_manager/manager_finance/finance_trust_scores/utils/ManagerFinanceTrustScoresHelpers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerFinanceTrustScores MSW handlers and CSV safety', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated and empty trust score lists', async () => {
    server.use(...createManagerFinanceTrustScoresHandlers('populated'));
    const popRes = await fetchManagerTrustScores();
    expect(popRes.success).toBe(true);
    if (popRes.success) {
      expect(popRes.data).toHaveLength(1);
      expect(popRes.data[0].smartId).toBe('LIB-1030');
    }

    server.use(...createManagerFinanceTrustScoresHandlers('empty'));
    const emptyRes = await fetchManagerTrustScores();
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success) expect(emptyRes.data).toEqual([]);
  });

  it('serves trust score detail and CSV export endpoints', async () => {
    server.use(...createManagerFinanceTrustScoresHandlers('populated'));

    const detailRes = await fetchManagerTrustScoreById('LIB-2045');
    expect(detailRes.success).toBe(true);
    if (detailRes.success) expect(detailRes.data.smartId).toBe('LIB-2045');

    const exportRes = await exportManagerTrustScoresReport({ badge: 'reliable' });
    expect(exportRes.success).toBe(true);
    if (exportRes.success) {
      expect(exportRes.data.filename).toBe('manager_trust_scores.csv');
      expect(exportRes.data.count).toBe(1);
    }
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerFinanceTrustScoresHandlers('serverError'));
    await expect(fetchManagerTrustScores()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerFinanceTrustScoresHandlers('unauthorized'));
    await expect(fetchManagerTrustScores()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerFinanceTrustScoresHandlers('timeout'));
    await expect(fetchManagerTrustScores()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('neutralizes CSV formula prefixes including CR, TAB, LF, and BOM', () => {
    expect(sanitizeManagerTrustScoresCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(sanitizeManagerTrustScoresCsvCell('\t+CMD')).toBe('"\'\t+CMD"');
    expect(sanitizeManagerTrustScoresCsvCell('\n-2+3')).toBe('"\'\n-2+3"');
    expect(sanitizeManagerTrustScoresCsvCell('\uFEFF@SUM(A1)')).toBe('"\'\uFEFF@SUM(A1)"');
  });

  it('maps backend HTTP statuses and error codes to localized error keys', () => {
    expect(resolveTrustScoresErrorKey(401)).toBe('UNAUTHORIZED');
    expect(resolveTrustScoresErrorKey(403, 'MANAGER.TRUST_SCORES.FORBIDDEN')).toBe('FORBIDDEN');
    expect(resolveTrustScoresErrorKey(404, 'MANAGER.TRUST_SCORES.NOT_FOUND')).toBe('NOT_FOUND');
    expect(resolveTrustScoresErrorKey(409)).toBe('CONFLICT');
    expect(resolveTrustScoresErrorKey(429)).toBe('RATE_LIMITED');
    expect(resolveTrustScoresErrorKey(503, 'MANAGER.TRUST_SCORES.DATABASE_UNAVAILABLE')).toBe('SERVER_ERROR');
    expect(resolveTrustScoresErrorKey(400, 'MANAGER.TRUST_SCORES.VALIDATION_FAILED')).toBe('LOAD_FAILED');
  });
});
