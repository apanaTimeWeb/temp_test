// RESPONSIBILITY: Behavioral unit tests for libraries-overview DTOs, KPIs, RAG, and authorization (Rule 101).
// FLOW: tsc + node --test -> superadmin-libraries-overview-use-cases.test.ts -> verifies real behavior.

import test from 'node:test';
import assert from 'node:assert/strict';
import { LibraryCreateRequestSchema } from '../../overview-dto/superadmin-libraries-overview-library-create-request.dto.ts';
import { LibraryAccountCreateRequestSchema } from '../../overview-dto/superadmin-libraries-overview-account-create-request.dto.ts';
import { parseDirectoryCommand } from '../../overview-dto/superadmin-libraries-overview-library-update-request.dto.ts';
import { buildLibrariesOverviewKpiSummary } from '../../overview-domain/superadmin-libraries-overview-read-model.domain.ts';
import { mapLibrariesOverviewToRagMarkdown } from '../../overview-mappers/superadmin-libraries-overview-rag.mapper.ts';
import { SuperadminLibrariesOverviewAuthorizationService } from '../../overview-services/superadmin-libraries-overview-authorization.service.ts';
import { LIBRARIES_OVERVIEW_DETERMINISTIC_SEEDS } from '../harness/libraries-overview.seed.ts';
import { SUPERADMIN_LIBRARIES_OVERVIEW_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

test('8-state mock scenario catalog defines all required canonical states', () => {
  assert.equal(Object.keys(SUPERADMIN_LIBRARIES_OVERVIEW_MOCK_SCENARIOS).length, 8);
});

test('library create and account create schemas reject unknown keys and accept valid payloads', () => {
  const validLib = LibraryCreateRequestSchema.safeParse({
    name: 'Apex Study Hall',
    libraryCode: 'APEX01',
    owner: 'Riya Verma',
    email: 'riya@apex.example',
    phone: '+91 9876543211',
    location: 'Delhi',
    city: 'New Delhi',
    planId: '11111111-1111-4111-8111-111111111101',
    adminPanelEnabled: true,
  });
  assert.equal(validLib.success, true);

  const badAcc = LibraryAccountCreateRequestSchema.safeParse({
    adminName: 'Riya',
    adminEmail: 'riya@apex.example',
    mobileNumber: '+91 9876543211',
    password: 'plaintext-not-allowed',
  });
  assert.equal(badAcc.success, false);

  const settingsCmd = parseDirectoryCommand(
    'settings',
    '33333333-3333-4333-8333-333333333301',
    '"0"',
    { adminPanelEnabled: true, managerModules: { attendance: true } },
  );
  assert.equal(settingsCmd.kind, 'settings');
});

test('KPI projection, PII-safe RAG markdown, and expired session guard behave deterministically', () => {
  const kpis = buildLibrariesOverviewKpiSummary(LIBRARIES_OVERVIEW_DETERMINISTIC_SEEDS);
  assert.deepEqual(kpis, {
    totalLibraries: 1,
    activeLibraries: 1,
    trialLibraries: 0,
    suspendedLibraries: 0,
    totalBranches: 2,
    totalStudents: 450,
  });

  const rag = mapLibrariesOverviewToRagMarkdown(LIBRARIES_OVERVIEW_DETERMINISTIC_SEEDS);
  assert.match(rag, /Central Study Hub/);
  assert.doesNotMatch(rag, /08ABCDE1234F1Z5/);

  const auth = new SuperadminLibrariesOverviewAuthorizationService();
  assert.throws(
    () => auth.assertAuthorized({ actorId: 'a', sessionId: 's', requestId: 'r', expiresAtMs: Date.now() - 10 }),
    /expired/i,
  );
});
