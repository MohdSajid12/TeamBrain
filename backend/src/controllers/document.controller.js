import fs from 'node:fs';
import fsp from 'node:fs/promises';
import mammoth from 'mammoth';
import { Document, Folder } from '../models/index.js';
import { logActivity } from '../services/activity.service.js';
import { documentFilePath, removeFile } from '../services/storage.service.js';
import { ROLES, DOCUMENT_MIME } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';
import { fileExtension, paginationMeta, parsePagination, sanitizeFileName, searchRegex } from '../utils/helpers.js';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { name: 1 },
  size: { size: -1 },
};

const canModify = (req, doc) =>
  req.role === ROLES.ADMIN || req.role === ROLES.MANAGER || String(doc.uploadedBy) === String(req.user._id);

async function resolveFolder(req, folderId) {
  if (!folderId) return null;
  const folder = await Folder.findOne({ _id: folderId, workspaceId: req.workspaceId }).select('name');
  if (!folder) throw ApiError.badRequest('Folder not found in this workspace');
  return folder;
}

async function loadDocument(req, { withFile = false } = {}) {
  const query = Document.findOne({ _id: req.params.id, workspaceId: req.workspaceId });
  if (withFile) query.select('+storedName');
  const doc = await query;
  if (!doc) throw ApiError.notFound('Document not found');
  return doc;
}

const withExtension = (doc) => {
  const name = sanitizeFileName(doc.name) || 'document';
  return fileExtension(name) === doc.fileType ? name : `${name}.${doc.fileType}`;
};

const populateDoc = (query) =>
  query.populate('uploadedBy', 'name avatar').populate('folderId', 'name color');

// GET /api/documents
export async function listDocuments(req, res) {
  const { q, type, folderId, sort = 'newest' } = req.query;
  const { page, limit, skip } = parsePagination(req.query);

  const filter = { workspaceId: req.workspaceId };
  if (q) filter.name = searchRegex(q);
  if (type) filter.fileType = type;
  if (folderId === 'root') filter.folderId = null;
  else if (folderId) filter.folderId = folderId;

  const [documents, total] = await Promise.all([
    populateDoc(Document.find(filter).sort(SORTS[sort]).skip(skip).limit(limit)),
    Document.countDocuments(filter),
  ]);

  res.json({ success: true, data: documents, pagination: paginationMeta(total, page, limit) });
}

// POST /api/documents  (multipart: files[], folderId?)
export async function uploadDocuments(req, res) {
  let folder;
  try {
    folder = await resolveFolder(req, req.body.folderId);
  } catch (err) {
    await Promise.all(req.files.map((f) => removeFile(f.path)));
    throw err;
  }

  const records = req.files.map((file) => ({
    workspaceId: req.workspaceId,
    folderId: folder?._id || null,
    name: sanitizeFileName(file.originalname),
    originalName: file.originalname,
    storedName: file.filename,
    fileType: fileExtension(file.originalname),
    mimeType: file.mimetype,
    size: file.size,
    uploadedBy: req.user._id,
    uploaderName: req.user.name,
  }));

  let created;
  try {
    created = await Document.insertMany(records);
  } catch (err) {
    await Promise.all(req.files.map((f) => removeFile(f.path)));
    throw err;
  }

  await Promise.all(
    created.map((doc) =>
      logActivity({
        req,
        action: 'document.uploaded',
        message: `${req.user.name} uploaded ${doc.name}${folder ? ` to ${folder.name}` : ''}`,
        targetType: 'document',
        targetId: doc._id,
        metadata: { fileType: doc.fileType, size: doc.size },
      })
    )
  );

  const documents = await populateDoc(Document.find({ _id: { $in: created.map((d) => d._id) } }));
  res.status(201).json({ success: true, data: documents });
}

// GET /api/documents/:id
export async function getDocument(req, res) {
  const doc = await populateDoc(Document.findOne({ _id: req.params.id, workspaceId: req.workspaceId }));
  if (!doc) throw ApiError.notFound('Document not found');
  res.json({ success: true, data: doc });
}

async function streamFile(req, res, disposition) {
  const doc = await loadDocument(req, { withFile: true });
  const filePath = documentFilePath(doc);
  try {
    await fsp.access(filePath);
  } catch {
    throw ApiError.notFound('The file for this document is missing from storage');
  }
  res.attachment(withExtension(doc));
  res.setHeader('Content-Type', DOCUMENT_MIME[doc.fileType]);
  res.setHeader('Content-Length', doc.size);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  if (disposition === 'inline') {
    res.setHeader('Content-Disposition', res.getHeader('Content-Disposition').replace(/^attachment/, 'inline'));
  }
  fs.createReadStream(filePath).on('error', (err) => res.destroy(err)).pipe(res);
}

// GET /api/documents/:id/download
export const downloadDocument = (req, res) => streamFile(req, res, 'attachment');

// GET /api/documents/:id/view  (inline, for PDF/TXT)
export const viewDocument = (req, res) => streamFile(req, res, 'inline');

// GET /api/documents/:id/preview  (DOCX -> HTML, TXT -> text)
export async function previewDocument(req, res) {
  const doc = await loadDocument(req, { withFile: true });
  const filePath = documentFilePath(doc);

  if (doc.fileType === 'docx') {
    try {
      const { value } = await mammoth.convertToHtml({ path: filePath });
      // Neutralise link schemes other than web, mail and in-page anchors
      const html = value.replace(/href="(?!https?:|mailto:|#)[^"]*"/gi, 'href="#"');
      return res.json({ success: true, data: { kind: 'html', html } });
    } catch {
      throw ApiError.badRequest('This DOCX file could not be previewed. Download it instead.');
    }
  }
  if (doc.fileType === 'txt') {
    const text = await fsp.readFile(filePath, 'utf8');
    return res.json({ success: true, data: { kind: 'text', text } });
  }
  res.json({ success: true, data: { kind: 'pdf' } });
}

// PATCH /api/documents/:id  { name }
export async function renameDocument(req, res) {
  const doc = await loadDocument(req);
  if (!canModify(req, doc)) throw ApiError.forbidden('Only the uploader, managers and admins can rename this document');

  const previous = doc.name;
  doc.name = sanitizeFileName(req.body.name);
  if (!doc.name) throw ApiError.badRequest('Name is required');
  await doc.save();

  await logActivity({
    req,
    action: 'document.renamed',
    message: `${req.user.name} renamed ${previous} to ${doc.name}`,
    targetType: 'document',
    targetId: doc._id,
  });
  res.json({ success: true, data: await populateDoc(Document.findById(doc._id)) });
}

// PATCH /api/documents/:id/move  { folderId | null }
export async function moveDocument(req, res) {
  const doc = await loadDocument(req);
  if (!canModify(req, doc)) throw ApiError.forbidden('Only the uploader, managers and admins can move this document');

  const folder = await resolveFolder(req, req.body.folderId);
  doc.folderId = folder?._id || null;
  await doc.save();

  await logActivity({
    req,
    action: 'document.moved',
    message: `${req.user.name} moved ${doc.name} to ${folder ? folder.name : 'All Documents'}`,
    targetType: 'document',
    targetId: doc._id,
  });
  res.json({ success: true, data: await populateDoc(Document.findById(doc._id)) });
}

// PATCH /api/documents/move  { documentIds[], folderId | null }
export async function bulkMoveDocuments(req, res) {
  const folder = await resolveFolder(req, req.body.folderId);
  const filter = { _id: { $in: req.body.documentIds }, workspaceId: req.workspaceId };
  if (req.role === ROLES.EMPLOYEE) filter.uploadedBy = req.user._id;

  const result = await Document.updateMany(filter, { folderId: folder?._id || null });
  if (result.modifiedCount) {
    await logActivity({
      req,
      action: 'document.moved',
      message: `${req.user.name} moved ${result.modifiedCount} document(s) to ${folder ? folder.name : 'All Documents'}`,
      targetType: 'folder',
      targetId: folder?._id,
    });
  }
  res.json({ success: true, data: { moved: result.modifiedCount } });
}

// DELETE /api/documents/:id
export async function deleteDocument(req, res) {
  const doc = await loadDocument(req, { withFile: true });
  if (!canModify(req, doc)) throw ApiError.forbidden('Only the uploader, managers and admins can delete this document');

  await Document.deleteOne({ _id: doc._id });
  await removeFile(documentFilePath(doc));

  await logActivity({
    req,
    action: 'document.deleted',
    message: `${req.user.name} deleted ${doc.name}`,
    targetType: 'document',
    targetId: doc._id,
  });
  res.json({ success: true, message: 'Document deleted' });
}
