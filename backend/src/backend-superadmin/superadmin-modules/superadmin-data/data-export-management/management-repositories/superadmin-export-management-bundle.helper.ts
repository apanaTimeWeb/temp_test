// RESPONSIBILITY: Packages single-branch (.xlsx or .zip w/ media) and whole-library multi-branch (.zip w/ MASTER + per-branch .xlsx + library_level + optional media).
// FLOW: SuperadminExportManagementStoreRepository -> bundle.helper.ts -> UPLOAD_ROOT/platform/exports/<jobId>.{xlsx|zip}

import { createHash, randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises';

import { ZipArchive } from 'archiver';
import type { DataSource } from 'typeorm';

import {
  type ExportArtifactResult,
  resolveExportRootDir,
  resolveSafeExportPath,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-engine.helper.js';
import {
  appendMediaToArchive,
  computeFileSha256,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-media.helper.js';
import {
  loadExitLibraryContextAsync,
  queryLibraryMetaSheetsAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-meta-queries.helper.js';
import { queryBranchExitSheetsAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-queries.helper.js';
import { sanitizeExportFileSegment } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-store-helpers.js';
import { buildExitWorkbookBufferAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-xlsx.helper.js';

export interface ExitBundleResult extends ExportArtifactResult {
  readonly downloadFileName: string;
  readonly storedFormat: 'XLSX' | 'ZIP';
  readonly mediaFileCount: number;
  readonly missingMediaCount: number;
}

export async function generateExitBundleArtifactAsync(input: {
  readonly ds: DataSource;
  readonly jobId: string;
  readonly scope: 'TENANT' | 'BRANCH';
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly includeMedia: boolean;
  readonly requestedFormat: string;
}): Promise<ExitBundleResult> {
  const nowIso = new Date().toISOString();
  const dateStamp = nowIso.slice(0, 10);
  const lib = await loadExitLibraryContextAsync(input.ds, input.libraryId, input.scope === 'BRANCH' ? input.branchId : null);
  const libSlug = sanitizeExportFileSegment(lib.name, 'Library');
  await mkdir(resolveExportRootDir(), { recursive: true, mode: 0o750 });

  // Single Branch WITHOUT media and XLSX requested -> direct .xlsx file!
  if (input.scope === 'BRANCH' && !input.includeMedia && input.requestedFormat === 'XLSX' && lib.branches[0]) {
    const br = lib.branches[0];
    const brSlug = sanitizeExportFileSegment(br.name, 'Branch');
    const downloadFileName = `${libSlug}_${brSlug}_${dateStamp}.xlsx`;
    const fileName = `${input.jobId}.xlsx`;
    const artifactRef = `platform/exports/${fileName}`;
    const target = resolveSafeExportPath(artifactRef);
    const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
    const data = await queryBranchExitSheetsAsync(input.ds, lib.id, br.id, false);
    const buffer = await buildExitWorkbookBufferAsync({
      title: `${lib.name} — ${br.name} Exit Handover`, libraryName: lib.name,
      scopeLabel: `Single Branch (${br.name} / ${br.code})`, generatedAtIso: nowIso, kpis: data.kpis, sheets: data.sheets,
    });
    const sha256Checksum = createHash('sha256').update(buffer).digest('hex');
    try {
      await writeFile(tmpTarget, buffer, { mode: 0o640 });
      await rename(tmpTarget, target);
      const info = await stat(target);
      return {
        artifactRef, sha256Checksum, sizeBytes: info.size, fileName, downloadFileName, storedFormat: 'XLSX',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        mediaFileCount: 0, missingMediaCount: 0,
      };
    } catch (err) {
      await unlink(tmpTarget).catch(() => undefined);
      throw err;
    }
  }

  // Otherwise -> structured .zip bundle (Branch+Media OR Whole Library with MASTER + per-branch + library_level + optional media)
  const brLabel = input.scope === 'BRANCH' && lib.branches[0] ? sanitizeExportFileSegment(lib.branches[0].name, 'Branch') : 'ALL_BRANCHES';
  const downloadFileName = `${libSlug}_${brLabel}_${dateStamp}.zip`;
  const fileName = `${input.jobId}.zip`;
  const artifactRef = `platform/exports/${fileName}`;
  const target = resolveSafeExportPath(artifactRef);
  const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
  const output = createWriteStream(tmpTarget, { mode: 0o640 });
  const archive = new ZipArchive({ zlib: { level: 6 } });
  const finalizePromise = new Promise<void>((resolve, reject) => {
    output.on('close', () => resolve());
    output.on('error', reject);
    archive.on('error', reject);
  });
  archive.pipe(output);

  let mediaFileCount = 0;
  let missingMediaList: string[] = [];
  const readmeLines = [
    'Smart Library 360 — Exit Data Handover Package',
    `Library: ${lib.name} (${lib.code})`,
    `Scope: ${input.scope === 'BRANCH' && lib.branches[0] ? `Branch (${lib.branches[0].name})` : `ALL BRANCHES (${lib.branches.length})`}`,
    `Generated At (UTC): ${nowIso}`,
    `Include Media: ${input.includeMedia ? 'YES' : 'NO'}`,
    'Security: Password hashes, MFA secrets, sessions, and other tenants are excluded.', '',
  ];

  try {
    if (input.scope === 'BRANCH' && lib.branches[0]) {
      const br = lib.branches[0];
      const brSlug = sanitizeExportFileSegment(br.name, 'Branch');
      const data = await queryBranchExitSheetsAsync(input.ds, lib.id, br.id, input.includeMedia);
      const wbBuf = await buildExitWorkbookBufferAsync({
        title: `${lib.name} — ${br.name} Exit Handover`, libraryName: lib.name,
        scopeLabel: `Single Branch (${br.name} / ${br.code})`, generatedAtIso: nowIso, kpis: data.kpis, sheets: data.sheets,
      });
      archive.append(wbBuf, { name: `${libSlug}_${brSlug}_${dateStamp}.xlsx` });
      readmeLines.push(`Branch: ${br.name} (${br.code}) — Active: ${data.kpis.Active_Members}, Payments Sum: ${data.kpis.Payments_Sum}`);
      if (input.includeMedia) {
        const res = await appendMediaToArchive(archive, data.mediaRefs);
        mediaFileCount = res.added;
        missingMediaList = res.missing;
      }
    } else {
      const master = await queryBranchExitSheetsAsync(input.ds, lib.id, null, input.includeMedia);
      const masterBuf = await buildExitWorkbookBufferAsync({
        title: `${lib.name} — MASTER All Branches Exit Handover`, libraryName: lib.name,
        scopeLabel: `ALL BRANCHES (${lib.branches.length})`, generatedAtIso: nowIso,
        kpis: { Branches_Count: lib.branches.length, ...master.kpis }, sheets: master.sheets,
      });
      archive.append(masterBuf, { name: `00_${libSlug}_MASTER_ALL_BRANCHES_${dateStamp}.xlsx` });
      readmeLines.push(`MASTER All Branches — Active: ${master.kpis.Active_Members}, Payments Sum: ${master.kpis.Payments_Sum}`);
      for (const br of lib.branches) {
        const brSlug = sanitizeExportFileSegment(br.name, 'Branch');
        const brData = await queryBranchExitSheetsAsync(input.ds, lib.id, br.id, false);
        const brBuf = await buildExitWorkbookBufferAsync({
          title: `${lib.name} — ${br.name} Exit Handover`, libraryName: lib.name,
          scopeLabel: `Branch (${br.name} / ${br.code})`, generatedAtIso: nowIso, kpis: brData.kpis, sheets: brData.sheets,
        });
        archive.append(brBuf, { name: `branches/${libSlug}_${brSlug}_${dateStamp}.xlsx` });
        readmeLines.push(`  - branches/${libSlug}_${brSlug}_${dateStamp}.xlsx (Members: ${brData.kpis.Total_Members}, Payments Sum: ${brData.kpis.Payments_Sum})`);
      }
      const metaSheets = await queryLibraryMetaSheetsAsync(input.ds, lib);
      const metaBuf = await buildExitWorkbookBufferAsync({
        title: `${lib.name} — Billing, Plans, Settings & Audit`, libraryName: lib.name,
        scopeLabel: 'Library Level Metadata', generatedAtIso: nowIso,
        kpis: { Library_Code: lib.code, Branches_Count: lib.branches.length }, sheets: metaSheets,
      });
      archive.append(metaBuf, { name: `library_level/${libSlug}_Billing_And_Settings_${dateStamp}.xlsx` });
      if (input.includeMedia) {
        const res = await appendMediaToArchive(archive, master.mediaRefs);
        mediaFileCount = res.added;
        missingMediaList = res.missing;
      }
    }

    readmeLines.push('', `Media Files Bundled: ${mediaFileCount}`, `Missing Media Files: ${missingMediaList.length}`);
    if (missingMediaList.length > 0) readmeLines.push(...missingMediaList.slice(0, 100).map((m) => `  MISSING: ${m}`));
    archive.append(Buffer.from(readmeLines.join('\n') + '\n', 'utf8'), { name: 'README_HANDOVER.txt' });
    await archive.finalize();
    await finalizePromise;
    await rename(tmpTarget, target);
    const { sha256, sizeBytes } = await computeFileSha256(target);
    return {
      artifactRef, sha256Checksum: sha256, sizeBytes, fileName, downloadFileName, storedFormat: 'ZIP',
      contentType: 'application/zip', mediaFileCount, missingMediaCount: missingMediaList.length,
    };
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
}
