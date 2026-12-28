// RESPONSIBILITY: Behavioral unit tests for libraries-overview DTOs, KPIs, RAG, and authorization (Rule 101).
// FLOW: tsc + node --test -> superadmin-libraries-overview-use-cases.test.ts -> verifies real behavior.

import test from 'node:test';
import assert from 'node:assert/strict';

import { parseLibraryAdminAccountCreateInput } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-admin-account-request.dto.js';
import { LibraryCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-create-request.dto.js';
import { LibraryAccountCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-account-create-request.dto.js';
import { LibraryImpersonationRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-impersonation-request.dto.js';
import { parseDirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';
import { buildLibrariesOverviewKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-domain/superadmin-libraries-overview-read-model.domain.js';
import { mapLibrariesOverviewToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-mappers/superadmin-libraries-overview-rag.mapper.js';
import { SuperadminLibrariesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-authorization.service.js';
import { SuperadminLibrariesOverviewAdminAccountRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-repositories/superadmin-libraries-overview-admin-account.repository.js';
import { LIBRARIES_OVERVIEW_DETERMINISTIC_SEEDS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-tests/harness/libraries-overview.seed.js';
import { SUPERADMIN_LIBRARIES_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-tests/fixtures/superadmin-libraries-overview-mock-scenarios.js';
import { ConflictException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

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
    { name: 'Apex Study Hall', city: 'New Delhi' },
  );
  assert.equal(settingsCmd.kind, 'settings');

  const validImp = LibraryImpersonationRequestSchema.safeParse({
    reason: 'Diagnosing branch sync issue',
    ticketRef: 'INC-204',
  });
  assert.equal(validImp.success, true);

  const shortImp = LibraryImpersonationRequestSchema.safeParse({ reason: 'ab' });
  assert.equal(shortImp.success, false);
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

test('provisionMainAdmin blocks taking over an existing public.users email and blocks soft-deleted directory conflicts', async () => {
  const repo = new SuperadminLibrariesOverviewAdminAccountRepository();
  const libId = '33333333-3333-4333-8333-333333333301';

  const existingUserManager = {
    query: async (sql: string) => {
      if (sql.includes('pg_advisory_xact_lock')) return [];
      if (sql.includes('superadmin_saas_subscriptions') || sql.includes('COUNT(*)::int')) return [{ subscription_id: '77777777-7777-4777-8777-777777777701', admin_limit: null, used_admins: 0 }];
      if (sql.includes('FROM public.libraries')) return [{ id: libId, name: 'Vidya Library' }];
      if (sql.includes('FROM public.superadmin_users_directory_records')) return [];
      if (sql.includes('INSERT INTO public.superadmin_users_directory_records')) return [{ id: '44444444-4444-4444-8444-444444444401' }];
      if (sql.includes('FROM public.users WHERE lower(email)')) return [{ id: '55555555-5555-4555-8555-555555555501' }];
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  } as unknown as EntityManager;

  await assert.rejects(
    () =>
      repo.provisionMainAdmin(existingUserManager, libId, {
        name: 'Takeover Attempt',
        username: 'takeover_admin',
        email: 'existing-superadmin@example.com',
        password: 'NewPassword#123',
      }),
    ConflictException,
  );

  const softDeletedDirManager = {
    query: async (sql: string) => {
      if (sql.includes('pg_advisory_xact_lock')) return [];
      if (sql.includes('superadmin_saas_subscriptions') || sql.includes('COUNT(*)::int')) return [{ subscription_id: '77777777-7777-4777-8777-777777777701', admin_limit: null, used_admins: 0 }];
      if (sql.includes('FROM public.libraries')) return [{ id: libId, name: 'Vidya Library' }];
      if (sql.includes('FROM public.superadmin_users_directory_records')) return [];
      if (sql.includes('INSERT INTO public.superadmin_users_directory_records')) return [];
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  } as unknown as EntityManager;

  await assert.rejects(
    () =>
      repo.provisionMainAdmin(softDeletedDirManager, libId, {
        name: 'Archived Dir User',
        username: 'archived_admin',
        email: 'archived@example.com',
        password: 'ValidPassword#123',
      }),
    ConflictException,
  );
});

test('Phase 1: auto-derived admin username, Active status, and enriched library create DTO', async () => {
  const parsedAdmin = parseLibraryAdminAccountCreateInput({
    name: 'Neha Sharma',
    username: '   ',
    email: 'neha.sharma@apexlib.in',
    phone: '+91 9876543210',
    password: 'StrongPassword#123',
  });
  assert.equal(parsedAdmin.username, undefined);

  const insertedParams: unknown[] = [];
  const autoUserManager = {
    query: async (sql: string, params: unknown[] = []) => {
      if (sql.includes('pg_advisory_xact_lock')) return [];
      if (sql.includes('superadmin_saas_subscriptions') || sql.includes('COUNT(*)::int')) return [{ subscription_id: '77777777-7777-4777-8777-777777777701', admin_limit: null, used_admins: 0 }];
      if (sql.includes('FROM public.libraries')) return [{ id: '33333333-3333-4333-8333-333333333301', name: 'Apex Lib' }];
      if (sql.includes('UNION ALL')) return [];
      if (sql.includes('FROM public.superadmin_users_directory_records')) return [];
      if (sql.includes('FROM public.users WHERE lower(email)')) return [];
      if (sql.includes('INSERT INTO public.users')) return [{ id: '55555555-5555-4555-8555-555555555599' }];
      if (sql.includes('FROM public.roles')) return [{ id: '66666666-6666-4666-8666-666666666601' }];
      if (sql.includes('FROM public.role_user_assignments')) return [];
      if (sql.includes('INSERT INTO public.role_user_assignments')) return [];
      if (sql.includes('INSERT INTO public.superadmin_users_directory_records')) {
        insertedParams.push(...params);
        return [{ id: '44444444-4444-4444-8444-444444444499' }];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  } as unknown as EntityManager;

  const receipt = await new SuperadminLibrariesOverviewAdminAccountRepository().provisionMainAdmin(
    autoUserManager,
    '33333333-3333-4333-8333-333333333301',
    parsedAdmin,
  );
  assert.equal(receipt.status, 'Active');
  assert.match(receipt.username, /^nehasharma_[0-9a-f]{4}$/);
  assert.equal(insertedParams[1], receipt.username);

  const cmd = parseDirectoryCommand('create', undefined, undefined, {
    name: 'Apex Study Hub',
    city: 'New Delhi',
    code: '',
    status: 'ACTIVE',
    planId: '11111111-1111-4111-8111-111111111101',
    billingCycle: 'YEARLY',
    organization: {
      legalBusinessName: 'Apex Pvt Ltd',
      ownerName: 'Neha Sharma',
      contactEmail: 'neha@apexlib.in',
      contactPhone: '+91 9876543210',
      address: 'Connaught Place',
      state: 'Delhi',
      postalCode: '110001',
      countryCode: 'IN',
      timezone: 'Asia/Kolkata',
      taxRegistrationNumber: null,
      websiteUrl: null,
    },
  });
  assert.equal(cmd.kind, 'create');
  if (cmd.kind === 'create') {
    assert.equal(cmd.code, undefined);
    assert.equal(cmd.status, 'ACTIVE');
    assert.equal(cmd.billingCycle, 'YEARLY');
    assert.equal(cmd.organization?.ownerName, 'Neha Sharma');
  }
});
