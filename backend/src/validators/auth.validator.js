import { body, param } from 'express-validator';
import { emailRule, nameRule, passwordRule, confirmPasswordRule } from './common.js';

export const signupRules = [
  nameRule('name', 'Full name'),
  nameRule('companyName', 'Company name'),
  emailRule(),
  passwordRule(),
  confirmPasswordRule(),
];

export const loginRules = [
  emailRule(),
  body('password').isString().notEmpty().withMessage('Password is required'),
  body('remember').optional().isBoolean().toBoolean(),
];

export const forgotPasswordRules = [emailRule()];

export const resetPasswordRules = [
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid reset link'),
  passwordRule(),
  confirmPasswordRule(),
];

export const invitationTokenRule = [
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid invitation link'),
];

export const acceptInvitationRules = [
  ...invitationTokenRule,
  nameRule('name', 'Full name'),
  passwordRule(),
  confirmPasswordRule(),
];
