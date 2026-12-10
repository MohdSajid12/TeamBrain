import { body } from 'express-validator';
import { nameRule, passwordRule, confirmPasswordRule } from './common.js';

export const updateProfileRules = [nameRule('name', 'Full name')];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  passwordRule('newPassword'),
  confirmPasswordRule('confirmPassword', 'newPassword'),
];
