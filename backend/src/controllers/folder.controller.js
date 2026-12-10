import { Folder, Document } from '../models/index.js';
import { logActivity } from '../services/activity.service.js';
import ApiError from '../utils/ApiError.js';
import { searchRegex } from '../utils/helpers.js';

async function loadFolder(req) {
  const folder = await Folder.findOne({ _id: req.params.id, workspaceId: req.workspaceId });
  if (!folder) throw ApiError.notFound('Folder not found');
  return folder;
}

async function folderStats(workspaceId, folderIds) {
  const rows = await Document.aggregate([
    { $match: { workspaceId, folderId: { $in: folderIds } } },
    { $group: { _id: '$folderId', count: { $sum: 1 }, size: { $sum: '$size' } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

// GET /api/folders
export async function listFolders(req, res) {
  const filter = { workspaceId: req.workspaceId };
  if (req.query.q) filter.name = searchRegex(req.query.q);

  const folders = await Folder.find(filter)
    .collation({ locale: 'en', strength: 2 })
    .sort({ name: 1 })
    .populate('createdBy', 'name')
    .lean();
  const stats = await folderStats(req.workspaceId, folders.map((f) => f._id));

  res.json({
    success: true,
    data: folders.map((f) => ({
      ...f,
      documentCount: stats.get(String(f._id))?.count || 0,
      totalSize: stats.get(String(f._id))?.size || 0,
    })),
  });
}

// GET /api/folders/:id
export async function getFolder(req, res) {
  const folder = await Folder.findOne({ _id: req.params.id, workspaceId: req.workspaceId })
    .populate('createdBy', 'name')
    .lean();
  if (!folder) throw ApiError.notFound('Folder not found');
  const stats = await folderStats(req.workspaceId, [folder._id]);
  const s = stats.get(String(folder._id));
  res.json({ success: true, data: { ...folder, documentCount: s?.count || 0, totalSize: s?.size || 0 } });
}

// POST /api/folders
export async function createFolder(req, res) {
  const folder = await Folder.create({
    workspaceId: req.workspaceId,
    name: req.body.name,
    description: req.body.description,
    color: req.body.color,
    createdBy: req.user._id,
  });

  await logActivity({
    req,
    action: 'folder.created',
    message: `${req.user.name} created the folder ${folder.name}`,
    targetType: 'folder',
    targetId: folder._id,
  });
  res.status(201).json({ success: true, data: { ...folder.toObject(), documentCount: 0, totalSize: 0 } });
}

// PATCH /api/folders/:id
export async function updateFolder(req, res) {
  const folder = await loadFolder(req);
  const previous = folder.name;
  for (const field of ['name', 'description', 'color']) {
    if (req.body[field] !== undefined) folder[field] = req.body[field];
  }
  await folder.save();

  if (previous !== folder.name) {
    await logActivity({
      req,
      action: 'folder.renamed',
      message: `${req.user.name} renamed the folder ${previous} to ${folder.name}`,
      targetType: 'folder',
      targetId: folder._id,
    });
  }
  res.json({ success: true, data: folder });
}

// DELETE /api/folders/:id  — documents inside move back to "All Documents"
export async function deleteFolder(req, res) {
  const folder = await loadFolder(req);
  const { modifiedCount } = await Document.updateMany(
    { workspaceId: req.workspaceId, folderId: folder._id },
    { folderId: null }
  );
  await Folder.deleteOne({ _id: folder._id });

  await logActivity({
    req,
    action: 'folder.deleted',
    message: `${req.user.name} deleted the folder ${folder.name}`,
    targetType: 'folder',
    targetId: folder._id,
    metadata: { documentsMoved: modifiedCount },
  });
  res.json({
    success: true,
    message: modifiedCount
      ? `Folder deleted. ${modifiedCount} document(s) moved to All Documents.`
      : 'Folder deleted',
  });
}
