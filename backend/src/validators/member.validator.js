import { body } from 'express-validator';
import { ROLE_VALUES, MEMBER_STATUS } from '../config/constants.js';
import { emailRule, nameRule, passwordRule, idParam } from './common.js';

const roleRule = body('role').isIn(ROLE_VALUES).withMessage(`Role must be one of: ${ROLE_VALUES.join(', ')}`);

export const inviteRules = [emailRule(), roleRule];

export const addMemberRules = [nameRule('name', 'Full name'), emailRule(), passwordRule(), roleRule];

export const updateRoleRules = [idParam(), roleRule];

export const updateStatusRules = [
  idParam(),
  body('status').isIn(Object.values(MEMBER_STATUS)).withMessage('Status must be active or inactive'),
];
