import { body } from 'express-validator';

export const updateWorkspaceRules = [
  body('name').optional().trim().notEmpty().withMessage('Company name is required').isLength({ max: 120 }),
  body('description').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description is too long'),
];
