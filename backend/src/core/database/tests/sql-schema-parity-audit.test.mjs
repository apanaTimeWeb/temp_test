// RESPONSIBILITY: Automated repo-wide invariant test asserting all runtime PostgreSQL table & column queries match migration schemas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const BACKEND_SRC = path.resolve(import.meta.dirname, '../..');

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function collectMigrationSchema() {
  const tableCols = new Map();
  const knownTables = new Set();

  function ensureTable(tbl) {
    const key = tbl.toLowerCase().replace(/["`]/g, '').trim();
    if (key) knownTables.add(key);
    return key;
  }

  function addCol(tbl, col) {
    const t = ensureTable(tbl);
    const c = col.toLowerCase().replace(/["`]/g, '').trim();
    if (!t || !c || !/^[a-z_][a-z0-9_]*$/.test(c)) return;
    if (!tableCols.has(t)) tableCols.set(t, new Set());
    tableCols.get(t).add(c);
  }

  const allTs = walk(BACKEND_SRC).filter((f) => f.endsWith('.ts'));
  const entityRe = /@Entity\(\s*(?:\{\s*name:\s*)?['"`]([a-zA-Z0-9_]+)['"`]/gi;
  for (const f of allTs) {
    const txt = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = entityRe.exec(txt)) !== null) ensureTable(m[1]);
  }

  const migFiles = allTs.filter((f) => f.includes('migration'));
  const colDefRe = /^"?([a-zA-Z0-9_]+)"?\s+(?:uuid|varchar|text|integer|int|bigint|boolean|bool|timestamptz|timestamp|date|numeric|jsonb|char|smallint|double|real|bytea|inet)\b/i;

  for (const f of migFiles) {
    const txt = fs.readFileSync(f, 'utf8').replace(/\\"/g, '"').replace(/\\n/g, '\n');
    const createHeadRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?"?([a-zA-Z0-9_]+)"?\s*\(/gi;
    let cmHead;
    while ((cmHead = createHeadRe.exec(txt)) !== null) {
      const curTbl = ensureTable(cmHead[1]);
      let idx = createHeadRe.lastIndex;
      let depth = 1;
      let start = idx;
      for (; idx < txt.length && depth > 0; idx++) {
        const ch = txt[idx];
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if ((ch === ',' && depth === 1) || (ch === ')' && depth === 0)) {
          const seg = txt.slice(start, idx).trim();
          start = idx + 1;
          if (!/^(?:CONSTRAINT|PRIMARY\s+KEY|UNIQUE|CHECK|FOREIGN\s+KEY)/i.test(seg)) {
            const cm = seg.match(colDefRe);
            if (cm) addCol(curTbl, cm[1]);
          }
        }
      }
    }

    const alterBlockRe = /ALTER\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?"?([a-zA-Z0-9_]+)"?([\s\S]{0,1200}?)(?:\);|`;)/gi;
    let am;
    while ((am = alterBlockRe.exec(txt)) !== null) {
      const tbl = am[1];
      const addRe = /ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?"?([a-zA-Z0-9_]+)"?/gi;
      let cm;
      while ((cm = addRe.exec(am[2])) !== null) addCol(tbl, cm[1]);
    }
  }

  return { knownTables, tableCols };
}

test('all runtime public.* SQL tables and INSERT/UPDATE/alias columns match migrations and entities', () => {
  const { knownTables, tableCols } = collectMigrationSchema();
  const runtimeFiles = walk(BACKEND_SRC).filter((f) =>
    (f.endsWith('.ts') || f.endsWith('.js')) &&
    !f.includes('tests') && !f.includes('.spec.') && !f.includes('.test.') &&
    !f.includes('migration') && !f.includes('contracts'),
  );

  const missingTables = [];
  const colIssues = [];
  const tblRefRe = /(?:FROM|JOIN|INTO|UPDATE)\s+public\.([a-zA-Z0-9_]+)/gi;
  const keywords = new Set(['where', 'on', 'set', 'join', 'left', 'right', 'inner', 'outer', 'order', 'group', 'limit', 'returning', 'values', 'as', 'and', 'or', 'union']);

  for (const f of runtimeFiles) {
    const txt = fs.readFileSync(f, 'utf8');
    const rel = path.relative(BACKEND_SRC, f).replace(/\\/g, '/');

    let m;
    while ((m = tblRefRe.exec(txt)) !== null) {
      const tbl = m[1].toLowerCase();
      if (!knownTables.has(tbl)) {
        missingTables.push({ tbl, file: rel });
      }
    }

    const insRe = /INSERT\s+INTO\s+public\.([a-zA-Z0-9_]+)\s*\(([\s\S]*?)\)\s*(?:VALUES|SELECT)/gi;
    while ((m = insRe.exec(txt)) !== null) {
      if (m[2].includes('${')) continue;
      const tbl = m[1].toLowerCase();
      const known = tableCols.get(tbl);
      if (!known) continue;
      const cols = m[2].split(',').map((c) => c.trim().replace(/"/g, '').toLowerCase()).filter(Boolean);
      for (const c of cols) {
        if (!known.has(c)) colIssues.push({ type: 'INSERT_COL', tbl, col: c, file: rel });
      }
    }

    const updRe = /UPDATE\s+public\.([a-zA-Z0-9_]+)(?:\s+[a-zA-Z_][a-zA-Z0-9_]*)?\s+SET\s+([\s\S]*?)\s+(?:WHERE|RETURNING)/gi;
    while ((m = updRe.exec(txt)) !== null) {
      const tbl = m[1].toLowerCase();
      const known = tableCols.get(tbl);
      if (!known) continue;
      const cleaned = m[2].replace(/\([^)]*\)/g, '');
      const lhsRe = /(?:^|,)\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*=/g;
      let lm;
      while ((lm = lhsRe.exec(cleaned)) !== null) {
        const c = lm[1].toLowerCase();
        if (!known.has(c)) colIssues.push({ type: 'UPDATE_COL', tbl, col: c, file: rel });
      }
    }

    const sqlBlocks = txt.match(/`[^`]*public\.[^`]*`|'[^']*public\.[^']*'/gs) || [];
    for (const blk of sqlBlocks) {
      const aliasRe = /(?:FROM|JOIN|UPDATE)\s+public\.([a-zA-Z0-9_]+)\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi;
      const aliases = new Map();
      while ((m = aliasRe.exec(blk)) !== null) {
        const tbl = m[1].toLowerCase();
        const al = m[2].toLowerCase();
        if (!keywords.has(al) && tableCols.has(tbl)) aliases.set(al, tbl);
      }
      for (const [al, tbl] of aliases.entries()) {
        const known = tableCols.get(tbl);
        // Check columns inside SELECT ... FROM and WHERE/JOIN clauses only (skip JS map callbacks after closing backtick)
        const sqlOnly = blk;
        const colRefRe = new RegExp(`\\b${al}\\.([a-z_][a-z0-9_]*)\\b`, 'g');
        let cm;
        while ((cm = colRefRe.exec(sqlOnly)) !== null) {
          const col = cm[1].toLowerCase();
          if (!known.has(col)) colIssues.push({ type: 'ALIAS_COL', tbl, alias: al, col, file: rel });
        }
      }
    }
  }

  assert.deepEqual(missingTables, []);
  assert.deepEqual(colIssues, []);
});
