// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, exceptions, and enterprise contracts for manager-finance-subscriptions (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { MANAGERFINANCESUBSCRIPTIONS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/fixtures/manager-finance-subscriptions-8states.fixture.js';
import { createManagerFinanceSubscriptionsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-tests/harness/manager-finance-subscriptions.harness.js';
import { mapManagerFinanceSubscriptionsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-mappers/manager-finance-subscriptions-rag.mapper.js';
import {
  ManagerFinanceSubscriptionsDatabaseUnavailableException,
  ManagerFinanceSubscriptionsNotFoundException,
  ManagerFinanceSubscriptionsTransactionFailedException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ManagerFinanceSubscriptions unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(MANAGERFINANCESUBSCRIPTIONS_8_STATES).length, 8);
    assert.equal(MANAGERFINANCESUBSCRIPTIONS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createManagerFinanceSubscriptionsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapManagerFinanceSubscriptionsListToRag(MANAGERFINANCESUBSCRIPTIONS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'manager-finance-subscriptions');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
  });

  it('constructs typed HTTP exceptions with canonical status codes and errorCodes', () => {
    const valErr = new ManagerFinanceSubscriptionsValidationException('Bad input');
    assert.equal(valErr.getStatus(), 400);
    assert.equal(valErr.errorCode, 'MANAGER_SUBSCRIPTIONS_VALIDATION_FAILED');

    const notFoundErr = new ManagerFinanceSubscriptionsNotFoundException();
    assert.equal(notFoundErr.getStatus(), 404);
    assert.equal(notFoundErr.errorCode, 'MANAGER_SUBSCRIPTIONS_NOT_FOUND');

    const dbErr = new ManagerFinanceSubscriptionsDatabaseUnavailableException();
    assert.equal(dbErr.getStatus(), 503);
    assert.equal(dbErr.errorCode, 'MANAGER_SUBSCRIPTIONS_DB_UNAVAILABLE');

    const txErr = new ManagerFinanceSubscriptionsTransactionFailedException();
    assert.equal(txErr.getStatus(), 500);
    assert.equal(txErr.errorCode, 'MANAGER_SUBSCRIPTIONS_TX_FAILED');
  });

  it('enforces enterprise controller, DTO, and tenant-isolated repository contracts', () => {
    const queryCtrl = readFileSync(
      resolve(MODULE_ROOT, 'subscriptions-controllers/manager-finance-subscriptions-query.controller.ts'),
      'utf8',
    );
    const cmdCtrl = readFileSync(
      resolve(MODULE_ROOT, 'subscriptions-controllers/manager-finance-subscriptions-command.controller.ts'),
      'utf8',
    );
    const dtoSrc = readFileSync(
      resolve(MODULE_ROOT, 'subscriptions-dto/manager-finance-subscriptions.dto.ts'),
      'utf8',
    );
    const repoSrc = readFileSync(
      resolve(MODULE_ROOT, 'subscriptions-repositories/manager-finance-subscriptions.repository.ts'),
      'utf8',
    );

    assert.match(queryCtrl, /@ApiBearerAuth\(\)/);
    assert.match(queryCtrl, /query\.format === 'rag'/);
    assert.match(queryCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(queryCtrl, /x-library-id/);

    assert.match(cmdCtrl, /@ApiBearerAuth\(\)/);
    assert.match(cmdCtrl, /new ParseUUIDPipe\(\{ version: '4' \}\)/);
    assert.doesNotMatch(cmdCtrl, /x-library-id/);

    assert.match(dtoSrc, /@IsIn\(\['json', 'rag'\]\)/);
    assert.match(dtoSrc, /@MaxLength\(32\)/);
    assert.match(dtoSrc, /@MaxLength\(255\)/);

    assert.match(repoSrc, /m\.library_id = sub\.library_id/);
    assert.match(repoSrc, /p\.library_id = sub\.library_id/);
    assert.match(repoSrc, /sh\.library_id = sub\.library_id/);
    assert.match(repoSrc, /LIMIT \$\$\{params\.length \+ 1\} OFFSET \$\$\{params\.length \+ 2\}/);
    assert.match(repoSrc, /FOR UPDATE/);
  });
});
