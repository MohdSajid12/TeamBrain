import { User, Workspace, WorkspaceMember, Invitation } from '../models/index.js';
import { logActivity } from '../services/activity.service.js';
import { MEMBER_STATUS } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';
import { hashToken, randomToken, searchRegex } from '../utils/helpers.js';
import env from '../config/env.js';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ROLE_LABELS = { admin: 'Workspace Admin', manager: 'Manager', employee: 'Employee' };

const memberView = (m) => ({
  _id: m._id,
  role: m.role,
  status: m.status,
  joinedAt: m.joinedAt,
  user: m.userId,
});

async function loadMember(req) {
  const member = await WorkspaceMember.findOne({ _id: req.params.id, workspaceId: req.workspaceId }).populate(
    'userId',
    'name email avatar'
  );
  if (!member) throw ApiError.notFound('Member not found');
  return member;
}

// The owner and the acting admin can't be demoted, deactivated or removed here.
async function assertManageable(req, member, action) {
  if (String(member.userId._id) === String(req.user._id)) {
    throw ApiError.badRequest(`You cannot ${action} your own account`);
  }
  const workspace = await Workspace.findById(req.workspaceId).select('owner');
  if (String(workspace.owner) === String(member.userId._id)) {
    throw ApiError.badRequest(`You cannot ${action} the workspace owner`);
  }
}

// GET /api/members
export async function listMembers(req, res) {
  const filter = { workspaceId: req.workspaceId };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.status = req.query.status;

  let members = await WorkspaceMember.find(filter)
    .populate('userId', 'name email avatar lastLoginAt')
    .sort({ joinedAt: 1 })
    .lean();
  members = members.filter((m) => m.userId);

  if (req.query.q) {
    const rx = searchRegex(req.query.q);
    members = members.filter((m) => rx.test(m.userId.name) || rx.test(m.userId.email));
  }

  const workspace = await Workspace.findById(req.workspaceId).select('owner').lean();
  res.json({
    success: true,
    data: members.map((m) => ({ ...memberView(m), isOwner: String(m.userId._id) === String(workspace.owner) })),
  });
}

// POST /api/members  (admin creates the account directly)
export async function addMember(req, res) {
  const { name, email, password, role } = req.body;
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({ name, email, password });
  let member;
  try {
    member = await WorkspaceMember.create({ workspaceId: req.workspaceId, userId: user._id, role, invitedBy: req.user._id });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  await Invitation.updateMany({ workspaceId: req.workspaceId, email, status: 'pending' }, { status: 'revoked' });

  await logActivity({
    req,
    action: 'member.joined',
    message: `${req.user.name} added ${user.name} as ${ROLE_LABELS[role]}`,
    targetType: 'member',
    targetId: member._id,
  });

  res.status(201).json({
    success: true,
    data: memberView({ ...member.toObject(), userId: { _id: user._id, name: user.name, email: user.email, avatar: '' } }),
  });
}

// GET /api/members/invitations
export async function listInvitations(req, res) {
  const invitations = await Invitation.find({
    workspaceId: req.workspaceId,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  })
    .populate('invitedBy', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: invitations });
}

// POST /api/members/invitations
export async function inviteMember(req, res) {
  const { email, role } = req.body;
  if (await User.exists({ email })) {
    throw ApiError.conflict('This person already has a TeamBrain account');
  }

  const token = randomToken();
  const invitation = await Invitation.findOneAndUpdate(
    { workspaceId: req.workspaceId, email, status: 'pending' },
    {
      role,
      tokenHash: hashToken(token),
      invitedBy: req.user._id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  const inviteUrl = `${env.CLIENT_URL}/invite/${token}`;
  if (!env.isTest) console.log(`[invitation] ${email}: ${inviteUrl}`);

  await logActivity({
    req,
    action: 'member.invited',
    message: `${req.user.name} invited ${email} as ${ROLE_LABELS[role]}`,
    targetType: 'invitation',
    targetId: invitation._id,
  });

  // No email service: the admin shares this link with the invitee.
  res.status(201).json({ success: true, data: { invitation, inviteUrl } });
}

// DELETE /api/members/invitations/:id
export async function revokeInvitation(req, res) {
  const invitation = await Invitation.findOneAndUpdate(
    { _id: req.params.id, workspaceId: req.workspaceId, status: 'pending' },
    { status: 'revoked' },
    { returnDocument: 'after' }
  );
  if (!invitation) throw ApiError.notFound('Invitation not found');
  res.json({ success: true, message: 'Invitation revoked' });
}

// PATCH /api/members/:id/role
export async function updateRole(req, res) {
  const member = await loadMember(req);
  await assertManageable(req, member, 'change the role of');
  const previous = member.role;
  if (previous === req.body.role) return res.json({ success: true, data: memberView(member) });

  member.role = req.body.role;
  await member.save();

  await logActivity({
    req,
    action: 'member.role_updated',
    message: `${req.user.name} changed ${member.userId.name}'s role from ${ROLE_LABELS[previous]} to ${ROLE_LABELS[member.role]}`,
    targetType: 'member',
    targetId: member._id,
  });
  res.json({ success: true, data: memberView(member) });
}

// PATCH /api/members/:id/status
export async function updateStatus(req, res) {
  const member = await loadMember(req);
  await assertManageable(req, member, 'deactivate');
  member.status = req.body.status;
  await member.save();

  const verb = member.status === MEMBER_STATUS.ACTIVE ? 'activated' : 'deactivated';
  await logActivity({
    req,
    action: 'member.status_updated',
    message: `${req.user.name} ${verb} ${member.userId.name}'s account`,
    targetType: 'member',
    targetId: member._id,
  });
  res.json({ success: true, data: memberView(member) });
}

// DELETE /api/members/:id
export async function removeMember(req, res) {
  const member = await loadMember(req);
  await assertManageable(req, member, 'remove');
  const { name, _id: userId } = member.userId;

  // Users belong to a single workspace, so removing the membership also removes the account.
  // Their documents and articles stay; names are kept as snapshots on those records.
  await WorkspaceMember.deleteOne({ _id: member._id });
  await User.deleteOne({ _id: userId });

  await logActivity({
    req,
    action: 'member.removed',
    message: `${req.user.name} removed ${name} from the workspace`,
    targetType: 'member',
    targetId: member._id,
  });
  res.json({ success: true, message: `${name} was removed from the workspace` });
}

