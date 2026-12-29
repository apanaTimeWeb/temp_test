// RESPONSIBILITY: Static SQL-to-Migration & Entity schema parity audit across the entire backend codebase.
// FLOW: npm run test:sql-parity -> parses all migrations + runtime SQL/entities -> fails on schema drift

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SRC_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function walk(dir, filter) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, filter));
    } else if (filter(full)) {
      out.push(full);
    }
  }
  return out;
}

function extractBalancedParens(str, openIdx) {
  let depth = 0;
  let inSingle = false;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'" && str[i - 1] !== '\\') {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle) continue;
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return { body: str.slice(openIdx + 1, i), endIdx: i };
    }
  }
  return null;
}

function splitTopLevelCommas(body) {
  const parts = [];
  let depth = 0;
  let inSingle = false;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "'" && body[i - 1] !== '\\') {
      inSingle = !inSingle;
      continue;
    }
    if (inSingle) continue;
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(body.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = body.slice(start).trim();
  if (last) parts.push(last);
  return parts;
}

// Extract JS string/template literals and merge adjacent `'a' + 'b'` concatenations.
function extractStringLiterals(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i);
      i = nl === -1 ? src.length : nl + 1;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      const start = i;
      i++;
      let val = '';
      while (i < src.length) {
        if (quote === '`' && src[i] === '$' && src[i + 1] === '{') {
          let depth = 1;
          i += 2;
          while (i < src.length && depth > 0) {
            if (src[i] === '{') depth++;
            else if (src[i] === '}') depth--;
            i++;
          }
          val += ' __EXPR__ ';
          continue;
        }
        if (src[i] === '\\' && i + 1 < src.length) {
          const n = src[i + 1];
          val += n === 'n' ? '\n' : n === 'r' ? '\r' : n === 't' ? '\t' : n;
          i += 2;
          continue;
        }
        if (src[i] === quote) {
          i++;
          break;
        }
        val += src[i];
        i++;
      }
      tokens.push({ value: val, start, end: i });
      continue;
    }
    i++;
  }
  const merged = [];
  for (const tok of tokens) {
    if (merged.length > 0 && /^\s*\+\s*$/.test(src.slice(merged[merged.length - 1].end, tok.start))) {
      merged[merged.length - 1].value += tok.value;
      merged[merged.length - 1].end = tok.end;
      continue;
    }
    merged.push({ ...tok });
  }
  return merged;
}

function extractBalancedBraces(str, openIdx) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    const prev = str[i - 1];
    if (inSingle) {
      if (ch === "'" && prev !== '\\') inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== '\\') inDouble = false;
      continue;
    }
    if (inBacktick) {
      if (ch === '`' && prev !== '\\') inBacktick = false;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inBacktick = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return { body: str.slice(openIdx + 1, i), endIdx: i };
    }
  }
  return null;
}

function extractUpMethodBody(src) {
  const m = src.match(/\bpublic\s+async\s+up\s*\([^)]*\)\s*(?::\s*Promise\s*<[^>]+>\s*)?\{|\basync\s+up\s*\([^)]*\)\s*(?::\s*Promise\s*<[^>]+>\s*)?\{/);
  if (!m) return src;
  const openIdx = src.indexOf('{', m.index + m[0].length - 1);
  if (openIdx < 0) return src;
  const bal = extractBalancedBraces(src, openIdx);
  return bal ? bal.body : src;
}

function buildMigrationSchema() {
  const migrationFiles = walk(
    SRC_ROOT,
    (p) => p.endsWith('.ts') && p.includes('migration') && !p.endsWith('.test.ts') && !p.endsWith('.spec.ts'),
  ).sort((a, b) => {
    const ta = (path.basename(a).match(/^(\d{13})-/) || [])[1] || '0';
    const tb = (path.basename(b).match(/^(\d{13})-/) || [])[1] || '0';
    if (ta !== tb) return ta.localeCompare(tb);
    return a.localeCompare(b);
  });
  const schema = new Map();
  const ensureTable = (tbl) => {
    const name = tbl.replace(/^public\./i, '').replace(/["`]/g, '').toLowerCase();
    if (!schema.has(name)) schema.set(name, new Set());
    return schema.get(name);
  };

  for (const file of migrationFiles) {
    const raw = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
    const src = extractUpMethodBody(raw);
    for (const { value: sqlText } of extractStringLiterals(src)) {
      if (!/\b(CREATE\s+TABLE|ALTER\s+TABLE)\b/i.test(sqlText)) continue;
      const createHeadRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?("?[a-zA-Z0-9_]+"?)\s*\(/gi;
      let m;
      while ((m = createHeadRe.exec(sqlText)) !== null) {
        const bal = extractBalancedParens(sqlText, m.index + m[0].length - 1);
        if (!bal) continue;
        const cols = ensureTable(m[1]);
        for (const item of splitTopLevelCommas(bal.body)) {
          const c = item.replace(/--[^\r\n]*/g, '').trim();
          if (!c || /^(PRIMARY\s+KEY|UNIQUE|CONSTRAINT|CHECK|FOREIGN\s+KEY|EXCLUDE)\b/i.test(c)) continue;
          const cm = c.match(/^"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+/);
          if (cm) cols.add(cm[1].toLowerCase());
        }
      }
      for (const stmt of sqlText.split(';')) {
        const ah = stmt.match(/ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:public\.)?("?[a-zA-Z0-9_]+"?)\s+([\s\S]*)/i);
        if (!ah) continue;
        const cols = ensureTable(ah[1]);
        const body = ah[2];
        for (const am of body.matchAll(/\bADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi)) {
          const col = am[1].replace(/"/g, '').toLowerCase();
          if (!['constraint', 'primary', 'unique', 'foreign', 'check'].includes(col)) cols.add(col);
        }
        for (const rm of body.matchAll(/\bRENAME\s+(?:COLUMN\s+)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)\s+TO\s+("?[a-zA-Z_][a-zA-Z0-9_]*"?)/gi)) {
          const oldCol = rm[1].replace(/"/g, '').toLowerCase();
          const newCol = rm[2].replace(/"/g, '').toLowerCase();
          if (oldCol !== 'to' && !['constraint', 'index'].includes(oldCol)) {
            cols.delete(oldCol);
            cols.add(newCol);
          }
        }
        for (const dm of body.matchAll(/\bDROP\s+COLUMN\s+(?:IF\s+EXISTS\s+)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)/gi)) {
          const col = dm[1].replace(/"/g, '').toLowerCase();
          cols.delete(col);
        }
      }
    }
  }
  return schema;
}

const IGNORE_TABLES = new Set([
  'information_schema', 'pg_catalog', 'pg_stat_activity', 'pg_stat_user_tables', 'pg_stat_replication', 'pg_class',
  'pg_namespace', 'pg_constraint', 'pg_index', 'pg_attribute', 'pg_tables', 'dual', 'unnest',
  'jsonb_array_elements', 'jsonb_array_elements_text', 'jsonb_each', 'jsonb_to_recordset',
  'generate_series', 'migrations', 'excluded', 'cte', 'changed', 'logged', 'queued', 'updated',
  'inserted', 'deleted', 'rows', 'target', 'source', 'sub', 'tmp', 'stats', 'summary', 'counts',
  'latest', 'ranked', 'income_m', 'expense_m', 'filtered_events',
  'currency_ref', 'filtered_s', 'filtered_e', 'tenant_tz', 'report_currency',
]);

const SQL_KEYWORDS = new Set([
  'WHERE', 'SET', 'VALUES', 'SELECT', 'ON', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'CROSS', 'FULL',
  'JOIN', 'GROUP', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'RETURNING', 'AND', 'OR', 'AS', 'USING',
  'DO', 'CONFLICT', 'UNION', 'EXCEPT', 'INTERSECT',
]);

const WHERE_FUNC_ALLOWLIST = new Set([
  'and', 'or', 'not', 'null', 'true', 'false', 'coalesce', 'upper', 'lower', 'trim', 'btrim',
  'length', 'now', 'current_timestamp', 'current_date', 'current_database', 'current_setting',
  'exists', 'case', 'when', 'then', 'else', 'end', 'any', 'all', 'interval', 'date', 'text',
  'uuid', 'nullif', 'greatest', 'least', 'extract',
]);

test('all runtime public.* SQL tables and INSERT/UPDATE/alias/single-table WHERE columns match migrations and entities', () => {
  const schema = buildMigrationSchema();
  assert.ok(schema.size >= 150, `Expected >= 150 parsed migration tables, got ${schema.size}`);

  const codeFiles = walk(
    SRC_ROOT,
    (p) => p.endsWith('.ts') && !p.endsWith('.test.ts') && !p.endsWith('.spec.ts') && !p.includes('migrations'),
  );
  const violations = [];

  for (const file of codeFiles) {
    const rel = path.relative(SRC_ROOT, file).replace(/\\/g, '/');
    const src = fs.readFileSync(file, 'utf8');

    // 1. Validate TypeORM @Entity and @Column names (explicit unquoted, JSON-quoted, or implicit property name) against up()-replayed migrations.
    const entityMatch = src.match(
      /@Entity\(\s*(?:['"]([a-zA-Z0-9_.]+)['"]|\{[^}]*name\s*:\s*['"]([a-zA-Z0-9_.]+)['"])/,
    );
    if (entityMatch) {
      const tbl = (entityMatch[1] || entityMatch[2]).replace(/^public\./i, '').toLowerCase();
      if (!schema.has(tbl)) {
        violations.push(`${rel}: unknown @Entity('${tbl}') not created by any migration`);
      } else {
        const cols = schema.get(tbl);
        const colDecRe = /@(?:Column|PrimaryColumn|PrimaryGeneratedColumn|CreateDateColumn|UpdateDateColumn|DeleteDateColumn)\s*\(/g;
        let cm;
        while ((cm = colDecRe.exec(src)) !== null) {
          const openIdx = cm.index + cm[0].length - 1;
          const bal = extractBalancedParens(src, openIdx);
          if (!bal) continue;
          const nm = bal.body.match(/["']?name["']?\s*:\s*["']([a-zA-Z0-9_]+)["']/);
          let colName = nm ? nm[1] : null;
          if (!colName) {
            const after = src.slice(bal.endIdx + 1, bal.endIdx + 160).trimStart();
            const pm = after.match(/^(?:public\s+|readonly\s+)?(?:declare\s+)?([a-zA-Z_][a-zA-Z0-9_]*)[?!]?\s*:/);
            if (pm) colName = pm[1];
          }
          if (colName && !cols.has(colName.toLowerCase())) {
            violations.push(`${rel}: @Column('${colName}') missing on ${tbl}`);
          }
        }
      }
    }

    // 2. Validate SQL literals/templates.
    for (const { value: cleaned } of extractStringLiterals(src)) {
      if (
        !/\b(?:SELECT\b[\s\S]*\bFROM\b|INSERT\s+INTO\b|UPDATE\s+(?:public\.)?[a-zA-Z_][a-zA-Z0-9_]*\s+SET\b|DELETE\s+FROM\b)/i.test(
          cleaned,
        )
      ) {
        continue;
      }
      if (/Failed to|Cannot |must be|INVALID/i.test(cleaned) && !/\b(SELECT|INSERT|UPDATE|DELETE)\b/.test(cleaned)) {
        continue;
      }

      const cteNames = new Set();
      for (const ctem of cleaned.matchAll(/(?:WITH|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\(/gi)) {
        cteNames.add(ctem[1].toLowerCase());
      }

      const tableRefs = [];
      let sawIgnoredSystemTable = false;
      const tblRe = /\b(?:FROM|JOIN|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(public\.)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)(?:\s+(?:AS\s+)?([a-zA-Z_][a-zA-Z0-9_]*))?/gi;
      let tm;
      while ((tm = tblRe.exec(cleaned)) !== null) {
        const hasPublic = Boolean(tm[1]);
        const tbl = tm[2].replace(/"/g, '').toLowerCase();
        if (cteNames.has(tbl)) continue;
        if (IGNORE_TABLES.has(tbl)) {
          sawIgnoredSystemTable = true;
          continue;
        }
        if (/^(select|distinct|from|where|lateral|only|generate_series|unnest|__expr__)$/i.test(tbl)) continue;
        const prefix = cleaned.slice(Math.max(0, tm.index - 40), tm.index).toUpperCase();
        if (/EXTRACT\s*\([^)]*$|DATE_PART\s*\([^)]*$|SUBSTRING\s*\([^)]*$|TRIM\s*\([^)]*$|AT\s+TIME\s+ZONE[^']*$/i.test(prefix)) {
          continue;
        }
        if (!hasPublic && !tbl.includes('_') && !schema.has(tbl)) continue;

        if (!schema.has(tbl)) {
          violations.push(`${rel}: unknown SQL table ${(hasPublic ? 'public.' : '') + tbl}`);
          continue;
        }

        let alias = tm[3] ? tm[3].toLowerCase() : null;
        if (alias && (SQL_KEYWORDS.has(alias.toUpperCase()) || alias === '__expr__')) alias = null;
        tableRefs.push({ table: tbl, alias });
      }

      if (tableRefs.length === 0) continue;

      const aliasMap = new Map();
      for (const ref of tableRefs) {
        if (ref.alias) aliasMap.set(ref.alias, ref.table);
      }

      // Check alias.col
      for (const acm of cleaned.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\b/g)) {
        const al = acm[1].toLowerCase();
        const col = acm[2].toLowerCase();
        if (al === 'public' || al === 'excluded') continue;
        const tbl = aliasMap.get(al);
        if (tbl && schema.has(tbl) && !schema.get(tbl).has(col)) {
          violations.push(`${rel}: unknown column ${al}.${col} on ${tbl}`);
        }
      }

      // Check INSERT INTO tbl (cols) + ON CONFLICT (cols)
      for (const im of cleaned.matchAll(/INSERT\s+INTO\s+(?:public\.)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)\s*\(([^)]+)\)/gi)) {
        const tbl = im[1].replace(/"/g, '').toLowerCase();
        if (!schema.has(tbl)) continue;
        const cols = schema.get(tbl);
        const colList = im[2]
          .split(',')
          .map((c) => c.trim().replace(/["`]/g, '').toLowerCase())
          .filter((c) => c && c !== '__expr__');
        for (const c of colList) {
          if (!cols.has(c)) violations.push(`${rel}: INSERT unknown column ${tbl}.${c}`);
        }
        for (const ocm of cleaned.matchAll(/ON\s+CONFLICT\s*\(([^)]+)\)/gi)) {
          for (const oc of ocm[1].split(',').map((s) => s.trim().replace(/["`]/g, '').toLowerCase())) {
            if (oc && !oc.includes('(') && !oc.startsWith("'") && !/^\d+$/.test(oc) && !cols.has(oc)) {
              violations.push(`${rel}: ON CONFLICT unknown column ${tbl}.${oc}`);
            }
          }
        }
      }

      // Check UPDATE tbl SET col =
      for (const um of cleaned.matchAll(
        /UPDATE\s+(?:public\.)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)(?:\s+(?:AS\s+)?[a-zA-Z_][a-zA-Z0-9_]*)?\s+SET\s+([\s\S]*?)(?:\bWHERE\b|\bRETURNING\b|$)/gi,
      )) {
        const tbl = um[1].replace(/"/g, '').toLowerCase();
        if (!schema.has(tbl)) continue;
        const cols = schema.get(tbl);
        for (const scm of um[2].matchAll(/(?:^|,)\s*(?:[a-zA-Z_]+\.)?("?[a-zA-Z_][a-zA-Z0-9_]*"?)\s*=/g)) {
          const c = scm[1].replace(/"/g, '').toLowerCase();
          if (c !== '__expr__' && !cols.has(c)) {
            violations.push(`${rel}: UPDATE SET unknown column ${tbl}.${c}`);
          }
        }
      }

      // Check unaliased single-table WHERE columns when no CTE / system catalog table is present.
      const uniqueTables = [...new Set(tableRefs.map((r) => r.table))];
      if (uniqueTables.length === 1 && cteNames.size === 0 && !sawIgnoredSystemTable && !cleaned.includes('__EXPR__')) {
        const tbl = uniqueTables[0];
        const cols = schema.get(tbl);
        const selectAliases = new Set();
        for (const asm of cleaned.matchAll(/\bAS\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi)) {
          selectAliases.add(asm[1].toLowerCase());
        }
        const whereIdx = cleaned.search(/\bWHERE\b/i);
        if (whereIdx >= 0) {
          const tail = cleaned.slice(whereIdx + 5);
          const beforeOrder = tail.split(/\b(?:ORDER\s+BY|GROUP\s+BY|LIMIT|RETURNING|ON\s+CONFLICT)\b/i)[0];
          const cmpRe = /(?:^|[\s(])([a-zA-Z_][a-zA-Z0-9_]*)\s*(?:=|!=|<>|<=|>=|<|>|\bIS\s+(?:NOT\s+)?NULL\b|\bIN\s*\(|\bILIKE\b|\bLIKE\b)/gi;
          let wm;
          while ((wm = cmpRe.exec(beforeOrder)) !== null) {
            const c = wm[1].toLowerCase();
            if (WHERE_FUNC_ALLOWLIST.has(c)) continue;
            const pre = beforeOrder.slice(Math.max(0, wm.index - 2), wm.index + 1);
            if (pre.includes('.') || pre.includes(':')) continue;
            if (!cols.has(c) && !selectAliases.has(c)) {
              violations.push(`${rel}: unaliased WHERE unknown column ${tbl}.${c}`);
            }
          }
        }
      }
    }
  }

  assert.deepEqual(violations, [], `SQL schema parity violations:\n${violations.join('\n')}`);
});

test('master migrations with TENANT verifyBoundary allow library.runtime_scope=master and backfill UPDATE columns exist', () => {
  const regSrc = fs.readFileSync(path.join(SRC_ROOT, 'core/database/master-runtime-migrations.registry.ts'), 'utf8');
  const importMap = new Map();
  for (const m of regSrc.matchAll(/import\s+\{\s*([A-Za-z0-9_]+)\s*\}\s+from\s+'@\/([^']+?)\.js';/g)) {
    importMap.set(m[1], path.join(SRC_ROOT, m[2] + '.ts'));
  }
  const arrMatch = regSrc.match(/export const MASTER_RUNTIME_MIGRATIONS\s*=\s*\[([\s\S]*?)\]/);
  const symbols = arrMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
  const issues = [];

  for (const sym of symbols) {
    const file = importMap.get(sym);
    assert.ok(file && fs.existsSync(file), `Registered migration file missing for ${sym}`);
    const src = fs.readFileSync(file, 'utf8');
    if (/TENANT migration boundary mismatch/i.test(src) && !/runtime_scope/i.test(src)) {
      issues.push(`${sym}: TENANT boundary guard would abort run-master-migrations on MASTER_DB`);
    }
    if (file.includes('179660000001')) {
      const addColsByTbl = new Map();
      for (const am of src.matchAll(/ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:public\.)?([a-zA-Z0-9_]+)([\s\S]*?);/gi)) {
        const tbl = am[1].toLowerCase();
        if (!addColsByTbl.has(tbl)) addColsByTbl.set(tbl, new Set());
        for (const cm of am[2].matchAll(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+([a-zA-Z0-9_]+)/gi)) {
          addColsByTbl.get(tbl).add(cm[1].toLowerCase());
        }
      }
      for (const um of src.matchAll(/UPDATE\s+(?:public\.)?([a-zA-Z0-9_]+)\s+SET\s+([\s\S]*?)\s+WHERE\b/gi)) {
        const tbl = um[1].toLowerCase();
        const added = addColsByTbl.get(tbl) || new Set();
        for (const sm of um[2].matchAll(/(?:^|,)\s*([a-zA-Z0-9_]+)\s*=/g)) {
          const col = sm[1].toLowerCase();
          if (!added.has(col) && col !== 'payload' && col !== 'updated_at') {
            issues.push(`${sym}: backfill updates ${tbl}.${col} without ADD COLUMN IF NOT EXISTS in same migration`);
          }
        }
      }
    }
  }
  assert.deepEqual(issues, [], `Master migration runtime issues:\n${issues.join('\n')}`);
});

test('outbox_events aggregate_id never passes raw non-UUID literal fallbacks', () => {
  const codeFiles = walk(
    SRC_ROOT,
    (p) => p.endsWith('.ts') && !p.endsWith('.test.ts') && !p.endsWith('.spec.ts') && !p.includes('migrations'),
  );
  const bad = [];
  for (const file of codeFiles) {
    const src = fs.readFileSync(file, 'utf8');
    if (!src.includes('INSERT INTO public.outbox_events')) continue;
    for (const m of src.matchAll(/INSERT\s+INTO\s+public\.outbox_events[\s\S]{0,450}/g)) {
      if (/\?\?\s*['"]default['"]/.test(m[0])) {
        bad.push(path.relative(SRC_ROOT, file));
      }
    }
  }
  assert.deepEqual(bad, [], `Non-UUID 'default' fallback found in outbox_events: ${bad.join(', ')}`);
});
