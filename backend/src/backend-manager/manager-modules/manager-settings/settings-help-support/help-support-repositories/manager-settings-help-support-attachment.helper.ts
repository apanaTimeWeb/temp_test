// RESPONSIBILITY: Safe private disk persistence & magic-byte validation for manager support ticket attachments (no SVG).
// FLOW: ManagerSettingsHelpSupportService -> helper -> private uploads/support-attachments directory

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { ManagerSettingsHelpSupportValidationException } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';

export const MAX_SUPPORT_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const SUPPORT_UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads', 'support-attachments');

export interface UploadedSupportFileLike {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  readonly buffer: Buffer;
}

export interface ValidatedSupportAttachment {
  readonly storageKey: string;
  readonly displayName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

const MAGIC_TYPES: ReadonlyArray<{
  readonly mime: string;
  readonly ext: string;
  readonly match: (buf: Buffer) => boolean;
}> = [
  {
    mime: 'image/png',
    ext: 'png',
    match: (buf) =>
      buf.length >= 8 &&
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a,
  },
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    match: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  {
    mime: 'image/webp',
    ext: 'webp',
    match: (buf) =>
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
  {
    mime: 'application/pdf',
    ext: 'pdf',
    match: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-',
  },
];

export function sanitizeAttachmentDisplayName(rawName: string): string {
  const base = path.basename(String(rawName || 'attachment'))
    .replaceAll(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'attachment').slice(0, 120);
}

function resolveSafeAttachmentPath(storageKey: string): string {
  const cleanKey = path.basename(storageKey);
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp|pdf)$/i.test(cleanKey)) {
    throw new ManagerSettingsHelpSupportValidationException('Invalid attachment storage key');
  }
  const resolved = path.resolve(SUPPORT_UPLOAD_ROOT, cleanKey);
  if (!resolved.startsWith(`${SUPPORT_UPLOAD_ROOT}${path.sep}`)) {
    throw new ManagerSettingsHelpSupportValidationException('Invalid attachment path');
  }
  return resolved;
}

export async function saveValidatedSupportAttachment(
  file: UploadedSupportFileLike | undefined,
): Promise<ValidatedSupportAttachment> {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new ManagerSettingsHelpSupportValidationException('Attachment file is empty or missing');
  }
  if (file.buffer.length > MAX_SUPPORT_ATTACHMENT_BYTES || file.size > MAX_SUPPORT_ATTACHMENT_BYTES) {
    throw new ManagerSettingsHelpSupportValidationException('Attachment exceeds maximum size of 5 MB');
  }
  const detected = MAGIC_TYPES.find((entry) => entry.match(file.buffer));
  if (!detected) {
    throw new ManagerSettingsHelpSupportValidationException(
      'Unsupported file format. Only PNG, JPG, WEBP, and PDF files are allowed.',
    );
  }
  const storageKey = `${randomUUID()}.${detected.ext}`;
  await mkdir(SUPPORT_UPLOAD_ROOT, { recursive: true });
  await writeFile(resolveSafeAttachmentPath(storageKey), file.buffer);
  return {
    storageKey,
    displayName: sanitizeAttachmentDisplayName(file.originalname),
    mimeType: detected.mime,
    sizeBytes: file.buffer.length,
  };
}

export async function readSupportAttachmentBuffer(storageKey: string): Promise<Buffer> {
  return readFile(resolveSafeAttachmentPath(storageKey));
}

export async function deleteSupportAttachmentQuietly(storageKey: string): Promise<void> {
  try {
    await unlink(resolveSafeAttachmentPath(storageKey));
  } catch {
    // Best-effort cleanup
  }
}
