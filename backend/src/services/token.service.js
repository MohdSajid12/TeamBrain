import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export function signAccessToken({ userId, workspaceId, tokenVersion = 0, remember = false }) {
  return jwt.sign({ sub: String(userId), ws: String(workspaceId), v: tokenVersion }, env.JWT_SECRET, {
    expiresIn: remember ? env.JWT_REMEMBER_EXPIRES_IN : env.JWT_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}
