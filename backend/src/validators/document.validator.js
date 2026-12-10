import { body, query } from 'express-validator';
import { DOCUMENT_TYPES } from '../config/constants.js';
import { idParam } from './common.js';

const folderIdBody = body('folderId')
  .optional({ values: 'falsy' })
  .isMongoId()
  .withMessage('Invalid folder');

export const listDocumentsRules = [
  query('type').optional({ values: 'falsy' }).isIn(Object.keys(DOCUMENT_TYPES)).withMessage('Invalid file type'),
  query('folderId')
    .optional({ values: 'falsy' })
    .custom((v) => v === 'root' || /^[a-f\d]{24}$/i.test(v))
    .withMessage('Invalid folder'),
  query('sort').optional().isIn(['newest', 'oldest', 'name', 'size']).withMessage('Invalid sort'),
  query('q').optional().isString().isLength({ max: 100 }),
];

export const uploadDocumentRules = [folderIdBody];

export const renameDocumentRules = [
  idParam(),
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 200 }).withMessage('Name is too long'),
];

export const moveDocumentRules = [idParam(), folderIdBody];

export const bulkMoveRules = [
  body('documentIds').isArray({ min: 1, max: 100 }).withMessage('Select at least one document'),
  body('documentIds.*').isMongoId().withMessage('Invalid document'),
  folderIdBody,
];
