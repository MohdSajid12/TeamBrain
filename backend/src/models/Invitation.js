import mongoose from 'mongoose';
import { ROLE_VALUES, ROLES } from '../config/constants.js';

const invitationSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ROLE_VALUES, default: ROLES.EMPLOYEE },
    tokenHash: { type: String, required: true, select: false },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked'],
      default: 'pending',
    },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
  },
  { timestamps: true }
);

invitationSchema.index({ workspaceId: 1, email: 1, status: 1 });
invitationSchema.index({ tokenHash: 1 });

export default mongoose.model('Invitation', invitationSchema);
