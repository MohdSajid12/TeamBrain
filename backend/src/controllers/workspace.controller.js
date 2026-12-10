import { Workspace } from '../models/index.js';
import { logActivity } from '../services/activity.service.js';
import { imageUrl, removeImageByUrl } from '../services/storage.service.js';
import ApiError from '../utils/ApiError.js';

// GET /api/workspace
export async function getWorkspace(req, res) {
  const workspace = await Workspace.findById(req.workspaceId).populate('owner', 'name email avatar');
  if (!workspace) throw ApiError.notFound('Workspace not found');
  res.json({ success: true, data: workspace });
}

// PATCH /api/workspace
export async function updateWorkspace(req, res) {
  const workspace = await Workspace.findById(req.workspaceId);
  if (!workspace) throw ApiError.notFound('Workspace not found');

  const changed = [];
  for (const field of ['name', 'description']) {
    if (req.body[field] !== undefined && req.body[field] !== workspace[field]) {
      workspace[field] = req.body[field];
      changed.push(field === 'name' ? 'company name' : field);
    }
  }
  await workspace.save();

  if (changed.length) {
    await logActivity({
      req,
      action: 'workspace.updated',
      message: `${req.user.name} updated the workspace ${changed.join(' and ')}`,
      targetType: 'workspace',
      targetId: workspace._id,
    });
  }
  res.json({ success: true, data: workspace });
}

// PUT /api/workspace/logo
export async function uploadLogo(req, res) {
  const workspace = await Workspace.findById(req.workspaceId);
  const previous = workspace.logo;
  workspace.logo = imageUrl(req.file.filename);
  await workspace.save();
  await removeImageByUrl(previous);

  await logActivity({
    req,
    action: 'workspace.updated',
    message: `${req.user.name} updated the workspace logo`,
    targetType: 'workspace',
    targetId: workspace._id,
  });
  res.json({ success: true, data: workspace });
}

// DELETE /api/workspace/logo
export async function removeLogo(req, res) {
  const workspace = await Workspace.findById(req.workspaceId);
  await removeImageByUrl(workspace.logo);
  workspace.logo = '';
  await workspace.save();
  res.json({ success: true, data: workspace });
}
