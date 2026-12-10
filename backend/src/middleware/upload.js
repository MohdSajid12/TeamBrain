import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import env from '../config/env.js';
import { DOCUMENT_TYPES, IMAGE_TYPES, MAX_IMAGE_SIZE_MB } from '../config/constants.js';
import { IMAGES_DIR, workspaceDocumentsDir, readHeader, removeFile } from '../services/storage.service.js';
import { fileExtension, randomToken } from '../utils/helpers.js';
import ApiError from '../utils/ApiError.js';

const MB = 1024 * 1024;

function typeFilter(allowed, label) {
  return (_req, file, cb) => {
    const ext = fileExtension(file.originalname);
    const mimes = allowed[ext];
    if (!mimes || !mimes.includes(file.mimetype)) {
      return cb(ApiError.badRequest(`Unsupported file type. Allowed: ${label}`));
    }
    cb(null, true);
  };
}

const randomName = (file) => `${Date.now()}-${randomToken(12)}.${fileExtension(file.originalname)}`;

const documentStorage = multer.diskStorage({
  destination(req, _file, cb) {
    const dir = workspaceDocumentsDir(req.workspaceId);
    fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir));
  },
  filename: (_req, file, cb) => cb(null, randomName(file)),
});

const imageStorage = multer.diskStorage({
  destination: IMAGES_DIR,
  filename: (_req, file, cb) => cb(null, randomName(file)),
});

const documentMulter = multer({
  storage: documentStorage,
  defParamCharset: 'utf8',
  limits: { fileSize: env.MAX_FILE_SIZE_MB * MB, files: 10 },
  fileFilter: typeFilter(DOCUMENT_TYPES, 'PDF, DOCX, TXT'),
});

const imageMulter = multer({
  storage: imageStorage,
  defParamCharset: 'utf8',
  limits: { fileSize: MAX_IMAGE_SIZE_MB * MB, files: 1 },
  fileFilter: typeFilter(IMAGE_TYPES, 'PNG, JPG, WEBP'),
});

// Magic-byte checks so a renamed executable can't pass as a PDF/DOCX/image
const SIGNATURES = {
  pdf: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
  docx: (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04,
  txt: (b) => !b.includes(0x00),
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};
SIGNATURES.jpeg = SIGNATURES.jpg;

async function verifySignatures(files) {
  const invalid = [];
  for (const file of files) {
    const ext = fileExtension(file.originalname);
    const header = await readHeader(file.path);
    if (header.length === 0 && ext !== 'txt') invalid.push(file.originalname);
    else if (!SIGNATURES[ext]?.(header)) invalid.push(file.originalname);
  }
  if (invalid.length) {
    await Promise.all(files.map((f) => removeFile(f.path)));
    throw ApiError.badRequest(`File content does not match its extension: ${invalid.join(', ')}`);
  }
}

const run = (middleware) => (req, res) =>
  new Promise((resolve, reject) => middleware(req, res, (err) => (err ? reject(err) : resolve())));

export const uploadDocuments = async (req, res, next) => {
  await run(documentMulter.array('files', 10))(req, res);
  if (!req.files?.length) throw ApiError.badRequest('Please choose at least one file to upload');
  await verifySignatures(req.files);
  next();
};

export const uploadImage = (field) => async (req, res, next) => {
  await run(imageMulter.single(field))(req, res);
  if (!req.file) throw ApiError.badRequest('Please choose an image to upload');
  await verifySignatures([req.file]);
  next();
};

export const imagesDir = path.resolve(IMAGES_DIR);
