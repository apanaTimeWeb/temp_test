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
