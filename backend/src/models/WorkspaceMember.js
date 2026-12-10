import mongoose from 'mongoose';
import { ROLE_VALUES, ROLES, MEMBER_STATUS } from '../config/constants.js';

const workspaceMemberSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    // A user belongs to exactly one workspace, so userId is globally unique here.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    role: { type: String, enum: ROLE_VALUES, default: ROLES.EMPLOYEE },
    status: { type: String, enum: Object.values(MEMBER_STATUS), default: MEMBER_STATUS.ACTIVE },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
workspaceMemberSchema.index({ workspaceId: 1, role: 1 });

export default mongoose.model('WorkspaceMember', workspaceMemberSchema);
