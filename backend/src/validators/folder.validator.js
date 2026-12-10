import { body } from 'express-validator';
import { idParam } from './common.js';

const nameRule = body('name').trim().notEmpty().withMessage('Folder name is required').isLength({ max: 100 }).withMessage('Folder name is too long');
const descriptionRule = body('description').optional().isString().trim().isLength({ max: 500 });
const colorRule = body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Invalid color');

export const createFolderRules = [nameRule, descriptionRule, colorRule];

export const updateFolderRules = [
  idParam(),
  body('name').optional().trim().notEmpty().withMessage('Folder name is required').isLength({ max: 100 }),
  descriptionRule,
  colorRule,
];
