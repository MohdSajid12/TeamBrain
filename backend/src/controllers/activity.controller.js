import { Activity } from '../models/index.js';
import { paginationMeta, parsePagination } from '../utils/helpers.js';

const GROUPS = ['document', 'folder', 'article', 'member', 'workspace'];

export async function listActivities(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 25 });
  const filter = { workspaceId: req.workspaceId };
  if (GROUPS.includes(req.query.type)) filter.action = new RegExp(`^${req.query.type}\\.`);

  const [activities, total] = await Promise.all([
    Activity.find(filter).populate('actor', 'name avatar').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Activity.countDocuments(filter),
  ]);
  res.json({ success: true, data: activities, pagination: paginationMeta(total, page, limit) });
}
