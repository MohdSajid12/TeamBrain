import { Activity, Document, Folder, KnowledgeArticle, WorkspaceMember } from '../models/index.js';
import { ROLES, ARTICLE_STATUS, MEMBER_STATUS } from '../config/constants.js';

// GET /api/dashboard
export async function getDashboard(req, res) {
  const ws = { workspaceId: req.workspaceId };
  const articleFilter =
    req.role === ROLES.EMPLOYEE ? { ...ws, status: ARTICLE_STATUS.PUBLISHED } : ws;

  const [documents, members, activeMembers, folders, articles, publishedArticles, storage, recentDocuments, recentActivities] =
    await Promise.all([
      Document.countDocuments(ws),
      WorkspaceMember.countDocuments(ws),
      WorkspaceMember.countDocuments({ ...ws, status: MEMBER_STATUS.ACTIVE }),
      Folder.countDocuments(ws),
      KnowledgeArticle.countDocuments(articleFilter),
      KnowledgeArticle.countDocuments({ ...ws, status: ARTICLE_STATUS.PUBLISHED }),
      Document.aggregate([{ $match: ws }, { $group: { _id: null, total: { $sum: '$size' } } }]),
      Document.find(ws)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('uploadedBy', 'name avatar')
        .populate('folderId', 'name color'),
      Activity.find(ws).sort({ createdAt: -1 }).limit(8).populate('actor', 'name avatar').lean(),
    ]);

  res.json({
    success: true,
    data: {
      stats: {
        documents,
        members,
        activeMembers,
        folders,
        articles,
        publishedArticles,
        storageUsed: storage[0]?.total || 0,
      },
      recentDocuments,
      recentActivities,
    },
  });
}
