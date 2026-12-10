import mongoose from 'mongoose';
import { DOCUMENT_TYPES } from '../config/constants.js';

const documentSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    folderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true, select: false },
    fileType: { type: String, enum: Object.keys(DOCUMENT_TYPES), required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploaderName: { type: String, default: '' },
  },
  { timestamps: true }
);

documentSchema.index({ workspaceId: 1, createdAt: -1 });
documentSchema.index({ workspaceId: 1, folderId: 1 });
documentSchema.index({ name: 'text', originalName: 'text' });

documentSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.storedName;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Document', documentSchema);
