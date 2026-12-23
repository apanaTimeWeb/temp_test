// RESPONSIBILITY: Static & instantiation regression test for MASTER_RUNTIME_MIGRATIONS ordering and uniqueness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MASTER_RUNTIME_MIGRATIONS } from '../master-runtime-migrations.registry.ts';
import { resolveMasterMigrationConfig } from '../run-master-migrations.ts';

function readRegisteredMigrationSymbols(relativePath, arrayExportName) {
  const source = readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');
  const match = source.match(new RegExp(`export\\s+const\\s+${arrayExportName}\\s*=\\s*\\[([\\s\\S]*?)\\]`));
  assert.ok(match, `Expected ${arrayExportName} in ${relativePath}`);
  return match[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

test('MASTER_RUNTIME_MIGRATIONS covers all 186 migrations with unique class names', () => {
  assert.equal(MASTER_RUNTIME_MIGRATIONS.length, 186);
  const loadedClassNames = MASTER_RUNTIME_MIGRATIONS.map((MigrationClass) => {
    const instance = new MigrationClass();
    assert.equal(typeof instance.up, 'function');
    assert.equal(typeof instance.down, 'function');
    assert.ok(instance.name.length > 0);
    return MigrationClass.name;
  });
  assert.equal(new Set(loadedClassNames).size, loadedClassNames.length);

  const expectedSymbols = [
    ...readRegisteredMigrationSymbols('master-schema.registry.ts', 'MASTER_CORE_MIGRATIONS'),
    ...readRegisteredMigrationSymbols('master-public-auth-schema.registry.ts', 'MASTER_PUBLIC_AUTH_MIGRATIONS'),
    ...readRegisteredMigrationSymbols('master-superadmin-schema.registry.ts', 'MASTER_SUPERADMIN_MIGRATIONS'),
    ...readRegisteredMigrationSymbols('tenant-schema.registry.ts', 'TENANT_MIGRATIONS'),
  ];
  for (const sym of expectedSymbols) {
    assert.ok(loadedClassNames.includes(sym), `Missing registered migration class ${sym}`);
  }
});

test('resolveMasterMigrationConfig resolves DB_USERNAME (and legacy DB_USER) and validates required fields', () => {
  const cfgCanonical = resolveMasterMigrationConfig({
    DB_HOST: '127.0.0.1',
    DB_PORT: '5432',
    DB_NAME: 'library_os_master',
    DB_USERNAME: 'postgres',
    DB_PASSWORD: 'secret',
    DB_SSL: 'false',
  });
  assert.equal(cfgCanonical.host, '127.0.0.1');
  assert.equal(cfgCanonical.port, 5432);
  assert.equal(cfgCanonical.database, 'library_os_master');
  assert.equal(cfgCanonical.username, 'postgres');
  assert.equal(cfgCanonical.ssl, false);

  const cfgLegacy = resolveMasterMigrationConfig({
    DB_HOST: '127.0.0.1',
    DB_PORT: '5432',
    DB_NAME: 'library_os_master',
    DB_USER: 'legacy_user',
    DB_PASSWORD: 'secret',
    DB_SSL: 'false',
  });
  assert.equal(cfgLegacy.username, 'legacy_user');
  assert.throws(() => resolveMasterMigrationConfig({}), /CONFIG_INVALID/);
});
