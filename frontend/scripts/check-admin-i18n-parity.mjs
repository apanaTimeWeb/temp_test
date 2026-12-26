#!/usr/bin/env node
// RESPONSIBILITY: Automated Phase 9 CI gate validating EN/HI parity, UTF-8 no-BOM, zero CJK periods, and zero stale demo strings.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../src');
const mergedEnPath = path.join(srcRoot, 'lib/locales/admin_merged_en.json');
const mergedHiPath = path.join(srcRoot, 'lib/locales/admin_merged_hi.json');

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out);
    else out[p] = v;
  }
  return out;
}

function walk(dir, re, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) walk(fp, re, acc);
    else if (re.test(e.name)) acc.push(fp);
  }
  return acc;
}

function readJsonChecked(fp, errors) {
  const buf = fs.readFileSync(fp);
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    errors.push(`BOM detected: ${path.relative(srcRoot, fp)}`);
  }
  const text = buf.toString('utf8');
  if (text.includes('\u3002')) {
    errors.push(`Stray CJK period (U+3002) detected: ${path.relative(srcRoot, fp)}`);
  }
  return { text, data: JSON.parse(text) };
}

const errors = [];
const mEn = readJsonChecked(mergedEnPath, errors);
const mHi = readJsonChecked(mergedHiPath, errors);
const fEn = flatten(mEn.data);
const fHi = flatten(mHi.data);

const onlyEn = Object.keys(fEn).filter((k) => !(k in fHi));
const onlyHi = Object.keys(fHi).filter((k) => !(k in fEn));
if (onlyEn.length) errors.push(`Merged keys missing in HI (${onlyEn.length}): ${onlyEn.slice(0, 10).join(', ')}`);
if (onlyHi.length) errors.push(`Merged keys missing in EN (${onlyHi.length}): ${onlyHi.slice(0, 10).join(', ')}`);

const staleRe = /integration not connected|demo-only|sample .*not connected|no live library kpi endpoint|no verified .* api contract is supplied|एकीकरण कनेक्ट नहीं|कोई लाइव लाइब्रेरी kpi एंडपॉइंट|सत्यापित .* api अनुबंध नहीं दिया गया/i;
for (const [k, v] of Object.entries(fEn)) {
  if (typeof v === 'string' && staleRe.test(v)) errors.push(`Stale EN string at ${k}: ${v}`);
}
for (const [k, v] of Object.entries(fHi)) {
  if (typeof v === 'string' && staleRe.test(v)) errors.push(`Stale HI string at ${k}: ${v}`);
}

const localEnFiles = walk(path.join(srcRoot, 'app/frontend_admin'), /_en\.json$/);
for (const ef of localEnFiles) {
  const hf = ef.replace(/_en\.json$/, '_hi.json');
  const enObj = readJsonChecked(ef, errors).data;
  if (!fs.existsSync(hf)) {
    errors.push(`Missing HI sibling: ${path.relative(srcRoot, hf)}`);
    continue;
  }
  const hiObj = readJsonChecked(hf, errors).data;
  const le = flatten(enObj);
  const lh = flatten(hiObj);
  const missHi = Object.keys(le).filter((k) => !(k in lh));
  const missEn = Object.keys(lh).filter((k) => !(k in le));
  if (missHi.length || missEn.length) {
    errors.push(`Local mismatch in ${path.relative(srcRoot, ef)}: missHi=${missHi.length}, missEn=${missEn.length}`);
  }
  const firstKey = Object.keys(enObj)[0];
  if (ef.includes('staff_attendance') || ef.includes('staff_payroll')) {
    const ns = ef.includes('staff_attendance') ? 'ADMIN_STAFF_ATTENDANCE' : 'ADMIN_STAFF_PAYROLL';
    const mergedNsEn = flatten(mEn.data[ns] ?? {});
    const mergedNsHi = flatten(mHi.data[ns] ?? {});
    const missMergedEn = Object.keys(le).filter((k) => !(k in mergedNsEn));
    const missMergedHi = Object.keys(lh).filter((k) => !(k in mergedNsHi));
    if (missMergedEn.length) errors.push(`${ns} missing in merged EN (${missMergedEn.length}): ${missMergedEn.slice(0, 5).join(', ')}`);
    if (missMergedHi.length) errors.push(`${ns} missing in merged HI (${missMergedHi.length}): ${missMergedHi.slice(0, 5).join(', ')}`);
  } else if (firstKey && firstKey in mEn.data) {
    const missMergedEn = Object.keys(le).filter((k) => !(k in fEn));
    const missMergedHi = Object.keys(lh).filter((k) => !(k in fHi));
    if (missMergedEn.length) errors.push(`${path.relative(srcRoot, ef)} missing in merged EN (${missMergedEn.length}): ${missMergedEn.slice(0, 5).join(', ')}`);
    if (missMergedHi.length) errors.push(`${path.relative(srcRoot, hf)} missing in merged HI (${missMergedHi.length}): ${missMergedHi.slice(0, 5).join(', ')}`);
  }
}

if (errors.length > 0) {
  console.error(`I18N_PARITY_FAIL (${errors.length} issues):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}
console.log(
  `I18N_PARITY_PASS: merged=${Object.keys(fEn).length}, localPairs=${localEnFiles.length}, cjk=0, bom=0, stale=0`,
);
