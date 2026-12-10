import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import env from '../config/env.js';

export const DOCUMENTS_DIR = path.join(env.UPLOAD_DIR, 'documents');
export const IMAGES_DIR = path.join(env.UPLOAD_DIR, 'images');

fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });

export const workspaceDocumentsDir = (workspaceId) => path.join(DOCUMENTS_DIR, String(workspaceId));

export const documentFilePath = (doc) => path.join(workspaceDocumentsDir(doc.workspaceId), doc.storedName);

export const imageUrl = (fileName) => `/uploads/images/${fileName}`;

export async function removeFile(filePath) {
  if (!filePath) return;
  try {
    await fsp.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Failed to delete file:', filePath, err.message);
  }
}

// Remove an image previously saved under /uploads/images
export async function removeImageByUrl(url) {
  if (!url || !url.startsWith('/uploads/images/')) return;
  await removeFile(path.join(IMAGES_DIR, path.basename(url)));
}

// Reads the first bytes of a file to verify its real format
export async function readHeader(filePath, length = 8192) {
  const handle = await fsp.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}
