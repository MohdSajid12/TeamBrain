import { User, Workspace, WorkspaceMember, Invitation } from '../models/index.js';
import { signAccessToken } from '../services/token.service.js';
import { logActivity } from '../services/activity.service.js';
import { ROLES, MEMBER_STATUS } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';
import { hashToken, randomToken } from '../utils/helpers.js';
import env from '../config/env.js';

export async function buildSession(user, membership, { remember = false } = {}) {
  const workspace = await Workspace.findById(membership.workspaceId);
  return {
    token: signAccessToken({ userId: user._id, workspaceId: membership.workspaceId, tokenVersion: user.tokenVersion, remember }),
    user: user.toJSON(),
    workspace: workspace?.toJSON(),
    role: membership.role,
    memberId: membership._id,
  };
}

// POST /api/auth/signup
export async function signup(req, res) {
  const { name, companyName, email, password } = req.body;

  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');

  // Standalone MongoDB has no transactions, so undo partial work on failure.
  const user = await User.create({ name, email, password });
  let workspace;
  try {
    workspace = await Workspace.create({ name: companyName, owner: user._id });
    const membership = await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: user._id,
      role: ROLES.ADMIN,
    });

    await logActivity({
      workspaceId: workspace._id,
      actor: user,
      action: 'workspace.created',
      message: `${user.name} created the ${workspace.name} workspace`,
      targetType: 'workspace',
      targetId: workspace._id,
    });

    res.status(201).json({ success: true, data: await buildSession(user, membership) });
  } catch (err) {
    await Promise.all([
      User.deleteOne({ _id: user._id }),
      workspace && Workspace.deleteOne({ _id: workspace._id }),
      WorkspaceMember.deleteOne({ userId: user._id }),
    ]);
    throw err;
  }
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email }).select('+password +tokenVersion');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('This account has been disabled');

  const membership = await WorkspaceMember.findOne({ userId: user._id });
  if (!membership) throw ApiError.forbidden('You are not a member of any workspace');
  if (membership.status !== MEMBER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Your account has been deactivated. Contact your workspace admin');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateModifiedOnly: true });

  res.json({ success: true, data: await buildSession(user, membership, { remember }) });
}

// GET /api/auth/me
export async function me(req, res) {
  const workspace = await Workspace.findById(req.workspaceId);
  res.json({
    success: true,
    data: { user: req.user.toJSON(), workspace, role: req.role, memberId: req.membership._id },
  });
}

// POST /api/auth/forgot-password
export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email });
  const response = {
    success: true,
    message: 'If an account exists for this email, a password reset link has been generated.',
  };

  if (user && user.isActive) {
    const token = randomToken();
    user.passwordResetToken = hashToken(token);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateModifiedOnly: true });

    const resetUrl = `${env.CLIENT_URL}/reset-password/${token}`;
    // No email service is configured. Log the link so it can be delivered manually,
    // and return it outside production to make local development possible.
    if (!env.isTest) console.log(`[password-reset] ${user.email}: ${resetUrl}`);
    if (!env.isProduction) response.devResetUrl = resetUrl;
  }

  res.json(response);
}

// POST /api/auth/reset-password/:token
export async function resetPassword(req, res) {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.params.token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires +tokenVersion');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password updated. You can now log in.' });
}

async function findPendingInvitation(token) {
  const invitation = await Invitation.findOne({ tokenHash: hashToken(token), status: 'pending' });
  if (!invitation || invitation.expiresAt < new Date()) {
    throw ApiError.badRequest('This invitation is invalid or has expired');
  }
  return invitation;
}

// GET /api/auth/invitations/:token
export async function getInvitation(req, res) {
  const invitation = await findPendingInvitation(req.params.token);
  const workspace = await Workspace.findById(invitation.workspaceId).select('name logo');
  res.json({
    success: true,
    data: { email: invitation.email, role: invitation.role, workspace, expiresAt: invitation.expiresAt },
  });
}

// POST /api/auth/invitations/:token/accept
export async function acceptInvitation(req, res) {
  const invitation = await findPendingInvitation(req.params.token);
  if (await User.exists({ email: invitation.email })) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({ name: req.body.name, email: invitation.email, password: req.body.password });
  let membership;
  try {
    membership = await WorkspaceMember.create({
      workspaceId: invitation.workspaceId,
      userId: user._id,
      role: invitation.role,
      invitedBy: invitation.invitedBy,
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  invitation.status = 'accepted';
  invitation.acceptedAt = new Date();
  await invitation.save();

  await logActivity({
    workspaceId: invitation.workspaceId,
    actor: user,
    action: 'member.joined',
    message: `${user.name} joined the workspace as ${invitation.role}`,
    targetType: 'member',
    targetId: membership._id,
  });

  res.status(201).json({ success: true, data: await buildSession(user, membership) });
}
