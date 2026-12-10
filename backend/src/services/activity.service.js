import { Activity } from '../models/index.js';

/**
 * Records a workspace activity. Logging must never break the request that
 * triggered it, so failures are reported and swallowed.
 */
export async function logActivity({ req, workspaceId, actor, action, message, targetType, targetId, metadata }) {
  try {
    const user = actor || req?.user;
    await Activity.create({
      workspaceId: workspaceId || req?.workspaceId,
      actor: user?._id,
      actorName: user?.name || '',
      action,
      message,
      targetType,
      targetId,
      metadata,
    });
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}
