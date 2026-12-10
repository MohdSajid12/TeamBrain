import mongoose from 'mongoose';
import { ACTIVITY_ACTIONS } from '../config/constants.js';

const activitySchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: '' },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    message: { type: String, required: true, maxlength: 500 },
    targetType: { type: String, enum: ['document', 'folder', 'article', 'member', 'workspace', 'invitation'] },
    targetId: { type: mongoose.Schema.Types.ObjectId },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ workspaceId: 1, createdAt: -1 });
activitySchema.index({ workspaceId: 1, action: 1, createdAt: -1 });

export default mongoose.model('Activity', activitySchema);
