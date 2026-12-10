import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#6938EF', match: /^#[0-9a-fA-F]{6}$/ },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Folder names are unique per workspace, ignoring case
folderSchema.index(
  { workspaceId: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);
folderSchema.index({ name: 'text', description: 'text' });

export default mongoose.model('Folder', folderSchema);
