import { User } from '../models/index.js';
import { imageUrl, removeImageByUrl } from '../services/storage.service.js';
import { signAccessToken } from '../services/token.service.js';
import ApiError from '../utils/ApiError.js';

// PATCH /api/profile
export async function updateProfile(req, res) {
  req.user.name = req.body.name;
  await req.user.save({ validateModifiedOnly: true });
  res.json({ success: true, data: req.user });
}

// PUT /api/profile/avatar
export async function uploadAvatar(req, res) {
  const previous = req.user.avatar;
  req.user.avatar = imageUrl(req.file.filename);
  await req.user.save({ validateModifiedOnly: true });
  await removeImageByUrl(previous);
  res.json({ success: true, data: req.user });
}

// DELETE /api/profile/avatar
export async function removeAvatar(req, res) {
  await removeImageByUrl(req.user.avatar);
  req.user.avatar = '';
  await req.user.save({ validateModifiedOnly: true });
  res.json({ success: true, data: req.user });
}

// PUT /api/profile/password
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  if (req.body.currentPassword === req.body.newPassword) {
    throw ApiError.badRequest('New password must be different from the current one');
  }
  user.password = req.body.newPassword;
  await user.save();

  // Existing tokens are now invalid; hand back a fresh one so this session continues.
  const token = signAccessToken({ userId: user._id, workspaceId: req.workspaceId, tokenVersion: user.tokenVersion });
  res.json({ success: true, message: 'Password changed successfully', data: { token } });
}
