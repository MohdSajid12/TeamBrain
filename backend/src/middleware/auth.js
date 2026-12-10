import { User, WorkspaceMember } from '../models/index.js';
import { verifyAccessToken } from '../services/token.service.js';
import ApiError from '../utils/ApiError.js';
import { MEMBER_STATUS } from '../config/constants.js';


export async function protect(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized('Please log in to continue');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Your session has expired' : 'Invalid token');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or disabled');
  if ((payload.v ?? 0) !== (user.tokenVersion ?? 0)) {
    throw ApiError.unauthorized('Password was changed recently. Please log in again');
  }

  const membership = await WorkspaceMember.findOne({ userId: user._id, workspaceId: payload.ws });
  if (!membership) throw ApiError.unauthorized('You are no longer a member of this workspace');
  if (membership.status !== MEMBER_STATUS.ACTIVE) {
    throw ApiError.forbidden('Your account has been deactivated. Contact your workspace admin');
  }

  req.user = user;
  req.membership = membership;
  req.workspaceId = membership.workspaceId;
  req.role = membership.role;
  next();
}

export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.role)) throw ApiError.forbidden();
    next();
  };
