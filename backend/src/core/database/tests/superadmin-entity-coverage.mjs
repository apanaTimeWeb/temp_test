// RESPONSIBILITY: Verify persistence source ownership, compilation coverage and explicit registration without activating schemas.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const registryFiles = [
  ['src/core/database/master-schema.registry.ts', 'MASTER_CORE_ENTITIES'],
  ['src/core/database/master-superadmin-schema.registry.ts', 'MASTER_SUPERADMIN_ENTITIES'],
  ['src/core/database/tenant-schema.registry.ts', 'TENANT_ENTITIES'],
];
const literal = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function covered(path, patterns) {
  const rel = path.replace(/^backend\//, '');
  return patterns.some(pattern => {
    const re = pattern.split('**/').map(part => part.split('*').map(literal).join('[^/]*')).join('(?:[^/]+/)*');
    return new RegExp('^' + re + '$').test(rel);
  });
}
export function registeredClasses(source, name) {
  const match = source.match(new RegExp('export\\s+const\\s+' + literal(name) + '\\s*=\\s*\\[([^\\]]*)\\]'));
  if (!match) throw Error('REGISTRATION_ARRAY_MISSING: ' + name);
  const values = match[1].split(',').map(x => x.trim()).filter(Boolean);
  if (values.some(x => !/^[A-Za-z_$][\w$]*$/.test(x))) throw Error('REGISTRATION_ARRAY_NOT_EXPLICIT: ' + name);
  return values;
}
export function auditCoverage({ registry, candidates, config, read }) {
  const active = registry.implementedOwnershipOverlay.tables;
  const conditional = registry.conditionalOwnershipOverlay.tables;
  const decisions = registry.entityCoverageDecisions ?? {};
  const noTable = new Set(decisions.noSeparateTable ?? []);
  const pending = new Set(decisions.pendingWithoutEntitySource ?? []);
  const issues = [], seen = new Map(), physical = new Set(), classes = new Set(), migrationPaths = new Set();
  const add = (code, subject) => issues.push({ code, subject });
  const safeRead = path => { try { return read(path); } catch { add('SOURCE_MISSING', path); return ''; } };
  const registration = new Map();
  for (const [path, name] of registryFiles) {
    try { for (const cls of registeredClasses(safeRead('backend/' + path), name)) {
      if (registration.has(cls)) add('DUPLICATE_REGISTRATION', cls);
      registration.set(cls, name === 'TENANT_ENTITIES' ? 'TENANT_DB' : 'MASTER_DB');
    } } catch (e) { add('REGISTRATION_INVALID', String(e.message)); }
  }
  const candidateIds = new Set(candidates.tables.map(r => r.logicalTableId));
  const sourceCache = new Map();
  for (const [rows, isActive] of [[active, true], [conditional, false]]) {
    for (const row of rows) {
      const { logical, physical: table, className, entity, migration, db } = row;
      if (!candidateIds.has(logical)) add('UNKNOWN_CANDIDATE', logical);
      if (seen.has(logical)) add('DUPLICATE_LOGICAL_OWNER', logical);
      if (physical.has(table)) add('DUPLICATE_PHYSICAL_OWNER', table);
      if (classes.has(className)) add('DUPLICATE_CLASS_OWNER', className);
      if (pending.has(logical) || noTable.has(logical)) add('CONFLICTING_CANDIDATE_DECISION', logical);
      seen.set(logical, row); physical.add(table); classes.add(className);
      const source = safeRead(entity);
      if (!/@Entity\s*\(\s*['"]([^'"]+)['"]/.test(source) || source.match(/@Entity\s*\(\s*['"]([^'"]+)['"]/)?.[1] !== table || !new RegExp('export\\s+class\\s+' + literal(className) + '\\b').test(source)) add('ENTITY_CLASS_TABLE_MISMATCH', entity);
      if (/STRUCTURAL_(?:RESERVATION|SCAFFOLD)_ONLY/.test(source)) add('ENTITY_PLACEHOLDER', entity);
      if (!covered(entity, config.include)) add('ENTITY_OUTSIDE_BUILD', entity);
      if (isActive && registration.get(className) !== db) add('ACTIVE_REGISTRATION_MISMATCH', className);
      if (!isActive) {
        if (row.activation !== 'BLOCKED') add('CONDITIONAL_ACTIVATION_FLAG', logical);
        if (registration.has(className)) add('CONDITIONAL_ENTITY_REGISTERED', className);
        if (!migration) { add('CONDITIONAL_MIGRATION_MISSING', logical); continue; }
        migrationPaths.add(migration);
        if (!covered(migration, config.include)) add('MIGRATION_OUTSIDE_BUILD', migration);
        if (!sourceCache.has(migration)) sourceCache.set(migration, safeRead(migration));
        const sql = sourceCache.get(migration).replaceAll('\\"', '"');
        if (!new RegExp('CREATE\\s+TABLE\\s+(?:"?public"?\\.)?"?' + literal(table) + '"?\\s*\\(', 'i').test(sql)) add('MIGRATION_TABLE_MISMATCH', migration + ':' + table);
      }
    }
  }
  for (const cls of registration.keys()) if (!active.some(r => r.className === cls)) add('REGISTRATION_WITHOUT_ACTIVE_OWNER', cls);
  for (const id of candidateIds) if (![seen.has(id), pending.has(id), noTable.has(id)].filter(Boolean).length) add('UNCLASSIFIED_CANDIDATE', id);
  for (const id of [...pending, ...noTable]) if (!candidateIds.has(id) || (pending.has(id) && noTable.has(id))) add('INVALID_REMAINING_DECISION', id);
  return { counts: { candidates: candidateIds.size, registered: active.length, conditional: conditional.length, withoutEntitySource: pending.size, noSeparateTable: noTable.size, conditionalMigrationSources: migrationPaths.size }, issues };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const backend = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
  const read = p => readFileSync(resolve(backend, p.replace(/^backend\//, '')), 'utf8');
  const json = p => JSON.parse(read(p));
  const report = auditCoverage({registry:json('backend/database-architecture/data-architecture-registry.json'),candidates:json('backend/database-architecture/entity-phase1/entity-candidate-registry-r3.json'),config:json('backend/tsconfig.persistence.json'),read});
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if (report.issues.length) process.exitCode=1;
}
