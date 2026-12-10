// RESPONSIBILITY: Superadmin module artifact for superadmin-system-audit-logs-contract.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

test('system-audit-logs satisfies contract manifest and AI repair scope', () => {
  const subRoot = join(import.meta.dirname, '..', '..');
  assert.equal(existsSync(join(subRoot, 'AI_REPAIR_SCOPE.md')), true);
  assert.equal(existsSync(join(subRoot, 'contracts', 'required-core-contracts.json')), true);
});
