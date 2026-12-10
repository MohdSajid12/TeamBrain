import mongoose from 'mongoose';
import { ARTICLE_STATUS } from '../config/constants.js';

const knowledgeArticleSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    content: { type: String, required: true, maxlength: 100000 },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      validate: [(tags) => tags.length <= 15, 'An article can have at most 15 tags'],
      default: [],
    },
    status: { type: String, enum: Object.values(ARTICLE_STATUS), default: ARTICLE_STATUS.DRAFT },
    publishedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, default: '' },
  },
  { timestamps: true }
);

knowledgeArticleSchema.index({ workspaceId: 1, status: 1, updatedAt: -1 });
knowledgeArticleSchema.index({ workspaceId: 1, category: 1 });
knowledgeArticleSchema.index(
  { title: 'text', description: 'text', content: 'text', tags: 'text' },
  { weights: { title: 10, tags: 5, description: 3, content: 1 } }
);

export default mongoose.model('KnowledgeArticle', knowledgeArticleSchema);
