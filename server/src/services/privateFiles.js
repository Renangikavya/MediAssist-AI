import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const storageRoot = path.resolve(process.env.UPLOAD_DIR || 'private-uploads');

export const MAX_REPORT_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024;
export const REPORT_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
export const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function ensureStorage() {
  await mkdir(storageRoot, { recursive: true, mode: 0o700 });
}

function safeKey() {
  return randomUUID();
}

function filePath(key) {
  if (!/^[a-f0-9-]{36}(?:\.(?:pdf|jpg|png|webp))?$/.test(key)) {
    const error = new Error('Stored file not found');
    error.status = 404;
    throw error;
  }
  return path.join(storageRoot, key);
}

function detectedImageMime(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export function detectReportMime(buffer) {
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  return detectedImageMime(buffer);
}

export async function saveReportFile(buffer, declaredMime) {
  const actualMime = detectReportMime(buffer);
  if (!actualMime || actualMime !== declaredMime || !REPORT_MIME_TYPES.has(actualMime)) {
    const error = new Error('File content does not match an allowed report type (PDF, JPEG, or PNG)');
    error.status = 415;
    throw error;
  }

  const extension = actualMime === 'application/pdf' ? '.pdf' : actualMime === 'image/png' ? '.png' : '.jpg';
  const key = `${safeKey()}${extension}`;
  await ensureStorage();
  await writeFile(filePath(key), buffer, { flag: 'wx', mode: 0o600 });
  return { key, mimeType: actualMime, size: buffer.length };
}

export async function saveProfilePhoto(buffer, declaredMime) {
  const actualMime = detectedImageMime(buffer);
  if (!actualMime || actualMime !== declaredMime || !IMAGE_MIME_TYPES.has(actualMime)) {
    const error = new Error('File content does not match an allowed image type');
    error.status = 415;
    throw error;
  }

  const extension = actualMime === 'image/png' ? '.png' : actualMime === 'image/webp' ? '.webp' : '.jpg';
  const key = `${safeKey()}${extension}`;
  await ensureStorage();
  await writeFile(filePath(key), buffer, { flag: 'wx', mode: 0o600 });
  return { key, mimeType: actualMime, size: buffer.length };
}

export function resolvePrivateFilePath(key) {
  return filePath(key);
}

export async function removePrivateFile(key) {
  await rm(filePath(key), { force: true });
}