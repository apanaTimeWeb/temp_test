// RESPONSIBILITY: Executable unit tests verifying libraries-overview validation HTTP status (400 BadRequestException) and directory command parsing.
// FLOW: Test runner -> parseLibraryDirectoryQuery & parseDirectoryCommand

import assert from 'node:assert/strict';
import test from 'node:test';

import { BadRequestException } from '@nestjs/common';

import {
  parseLibraryDirectoryQuery,
  parseLibraryPlanDirectoryQuery,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-filter.dto.js';
import { parseDirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';
import { LibrarySettingsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-settings.repository.js';

test('libraries-overview query & command DTO parsers throw BadRequestException (HTTP 400) on invalid inputs', () => {
  assert.throws(() => parseLibraryDirectoryQuery({ page: 10001 }), BadRequestException);
  assert.throws(() => parseLibraryDirectoryQuery({ search: 'x'.repeat(35) }), BadRequestException);
  assert.throws(() => parseLibraryPlanDirectoryQuery({ plan: 'invalid-tier' }), BadRequestException);

  assert.throws(
    () => parseDirectoryCommand('status', 'not-a-uuid', '"0"', { status: 'Active' }),
    BadRequestException,
  );
  assert.throws(
    () => parseDirectoryCommand('settings', '33333333-3333-4333-8333-333333333301', '"0"', {}),
    BadRequestException,
  );

  const valid = parseLibraryPlanDirectoryQuery({ page: '1', limit: '50', plan: 'pro', status: 'active' });
  assert.equal(valid.filter.planTier, 'PROFESSIONAL');
  assert.equal(valid.filter.status, 'ACTIVE');
});

test('settings command supports live profile edits, 16-char phone, and explicit null clears on ACTIVE libraries', async () => {
  const id = '33333333-3333-4333-8333-333333333301';
  const parsed = parseDirectoryCommand('settings', id, '"2"', {
    name: 'Apex Central',
    city: 'Patna',
    ownerName: 'Rajesh Sharma',
    contactEmail: '',
    contactPhone: '+91 11 2341 5678',
    taxRegistrationNumber: '  ',
  });
  assert.equal(parsed.kind, 'settings');
  if (parsed.kind === 'settings') {
    assert.equal(parsed.settings.contactEmail, null);
    assert.equal(parsed.settings.taxRegistrationNumber, null);
    assert.equal(parsed.settings.contactPhone, '+91 11 2341 5678');
  }
  assert.throws(
    () => parseDirectoryCommand('settings', id, '"2"', { contactEmail: 'not-an-email' }),
    BadRequestException,
  );
  assert.throws(
    () => parseDirectoryCommand('settings', id, '"2"', { name: 'Bad\nName' }),
    BadRequestException,
  );

  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const tx = {
    queryRunner: { isTransactionActive: true },
    async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      return [{ id, revision: 3 }];
    },
  };
  if (parsed.kind === 'settings') {
    const receipt = await new LibrarySettingsRepository('master_db').update(tx, parsed);
    assert.deepEqual(receipt, { id, revision: 3 });
    assert.match(calls[0].sql, /owner_name=CASE WHEN \$10::boolean/);
    assert.match(calls[0].sql, /contact_email=CASE WHEN \$11::boolean/);
    assert.match(calls[0].sql, /contact_phone=CASE WHEN \$12::boolean/);
    assert.match(calls[0].sql, /tax_registration_number=CASE WHEN \$13::boolean/);
    assert.deepEqual(calls[0].params?.slice(9, 13), [true, true, true, true]);
    assert.equal(calls[0].params?.[6], null);
    assert.equal(calls[0].params?.[8], null);
  }
});
