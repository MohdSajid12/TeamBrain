import { Document, Folder, KnowledgeArticle } from '../models/index.js';
import { ROLES, ARTICLE_STATUS } from '../config/constants.js';
import { searchRegex } from '../utils/helpers.js';

// GET /api/search?q=handbook  — plain database search across a workspace
export async function globalSearch(req, res) {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q.length < 2) {
    return res.json({ success: true, data: { documents: [], folders: [], articles: [] } });
  }
  const rx = searchRegex(q);
  const ws = { workspaceId: req.workspaceId };
  const limit = Math.min(20, parseInt(req.query.limit, 10) || 5);

  const articleFilter = { ...ws, $or: [{ title: rx }, { description: rx }, { tags: rx }, { category: rx }, { content: rx }] };
  if (req.role === ROLES.EMPLOYEE) articleFilter.status = ARTICLE_STATUS.PUBLISHED;

  const [documents, folders, articles] = await Promise.all([
    Document.find({ ...ws, name: rx }).sort({ createdAt: -1 }).limit(limit).select('name fileType size folderId createdAt').lean(),
    Folder.find({ ...ws, $or: [{ name: rx }, { description: rx }] }).sort({ name: 1 }).limit(limit).select('name color description').lean(),
    KnowledgeArticle.find(articleFilter).sort({ updatedAt: -1 }).limit(limit).select('title category description status updatedAt').lean(),
  ]);

  res.json({ success: true, data: { documents, folders, articles } });
}
