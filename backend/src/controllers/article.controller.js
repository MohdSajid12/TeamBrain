import { KnowledgeArticle } from '../models/index.js';
import { logActivity } from '../services/activity.service.js';
import { ROLES, ARTICLE_STATUS } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';
import { paginationMeta, parsePagination, searchRegex } from '../utils/helpers.js';

const isEditor = (req) => req.role === ROLES.ADMIN || req.role === ROLES.MANAGER;

const populateArticle = (query) =>
  query.populate('createdBy', 'name avatar').populate('updatedBy', 'name');

// Employees only ever see published articles
function visibilityFilter(req) {
  const filter = { workspaceId: req.workspaceId };
  if (!isEditor(req)) filter.status = ARTICLE_STATUS.PUBLISHED;
  return filter;
}

async function loadArticle(req) {
  const article = await KnowledgeArticle.findOne({ _id: req.params.id, ...visibilityFilter(req) });
  if (!article) throw ApiError.notFound('Article not found');
  return article;
}

// GET /api/articles
export async function listArticles(req, res) {
  const { q, category, status } = req.query;
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12 });

  const filter = visibilityFilter(req);
  if (status && isEditor(req)) filter.status = status;
  if (category) filter.category = category;
  if (q) {
    const rx = searchRegex(q);
    filter.$or = [{ title: rx }, { description: rx }, { content: rx }, { tags: rx }, { category: rx }];
  }

  const [articles, total] = await Promise.all([
    populateArticle(KnowledgeArticle.find(filter).select('-content').sort({ updatedAt: -1 }).skip(skip).limit(limit)),
    KnowledgeArticle.countDocuments(filter),
  ]);
  res.json({ success: true, data: articles, pagination: paginationMeta(total, page, limit) });
}

// GET /api/articles/categories
export async function listCategories(req, res) {
  const categories = await KnowledgeArticle.distinct('category', visibilityFilter(req));
  res.json({ success: true, data: categories.sort((a, b) => a.localeCompare(b)) });
}

// GET /api/articles/:id
export async function getArticle(req, res) {
  const article = await populateArticle(KnowledgeArticle.findOne({ _id: req.params.id, ...visibilityFilter(req) }));
  if (!article) throw ApiError.notFound('Article not found');
  res.json({ success: true, data: article });
}

// POST /api/articles
export async function createArticle(req, res) {
  const { title, category, description, content, tags, status = ARTICLE_STATUS.DRAFT } = req.body;
  const article = await KnowledgeArticle.create({
    workspaceId: req.workspaceId,
    title,
    category,
    description,
    content,
    tags,
    status,
    publishedAt: status === ARTICLE_STATUS.PUBLISHED ? new Date() : undefined,
    createdBy: req.user._id,
    updatedBy: req.user._id,
    authorName: req.user.name,
  });

  await logActivity({
    req,
    action: 'article.created',
    message: `${req.user.name} created the article "${article.title}"${status === ARTICLE_STATUS.PUBLISHED ? ' and published it' : ''}`,
    targetType: 'article',
    targetId: article._id,
  });
  res.status(201).json({ success: true, data: await populateArticle(KnowledgeArticle.findById(article._id)) });
}

// PATCH /api/articles/:id
export async function updateArticle(req, res) {
  const article = await loadArticle(req);
  const wasPublished = article.status === ARTICLE_STATUS.PUBLISHED;

  for (const field of ['title', 'category', 'description', 'content', 'tags', 'status']) {
    if (req.body[field] !== undefined) article[field] = req.body[field];
  }
  if (!wasPublished && article.status === ARTICLE_STATUS.PUBLISHED) article.publishedAt = new Date();
  article.updatedBy = req.user._id;
  await article.save();

  await logActivity({
    req,
    action: 'article.updated',
    message: `${req.user.name} updated the article "${article.title}"`,
    targetType: 'article',
    targetId: article._id,
  });
  res.json({ success: true, data: await populateArticle(KnowledgeArticle.findById(article._id)) });
}

// PATCH /api/articles/:id/publish  { published: boolean }
export async function setPublished(req, res) {
  const article = await loadArticle(req);
  const publish = Boolean(req.body.published);
  article.status = publish ? ARTICLE_STATUS.PUBLISHED : ARTICLE_STATUS.DRAFT;
  if (publish) article.publishedAt = new Date();
  article.updatedBy = req.user._id;
  await article.save();

  await logActivity({
    req,
    action: publish ? 'article.published' : 'article.unpublished',
    message: `${req.user.name} ${publish ? 'published' : 'unpublished'} the article "${article.title}"`,
    targetType: 'article',
    targetId: article._id,
  });
  res.json({ success: true, data: await populateArticle(KnowledgeArticle.findById(article._id)) });
}

// DELETE /api/articles/:id
export async function deleteArticle(req, res) {
  const article = await loadArticle(req);
  await KnowledgeArticle.deleteOne({ _id: article._id });

  await logActivity({
    req,
    action: 'article.deleted',
    message: `${req.user.name} deleted the article "${article.title}"`,
    targetType: 'article',
    targetId: article._id,
  });
  res.json({ success: true, message: 'Article deleted' });
}
