import { body, query } from 'express-validator';
import { ARTICLE_STATUS } from '../config/constants.js';
import { idParam } from './common.js';

const tagsRule = body('tags')
  .optional()
  .customSanitizer((value) => {
    const list = Array.isArray(value) ? value : String(value || '').split(',');
    return [...new Set(list.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
  })
  .custom((tags) => tags.length <= 15 && tags.every((t) => t.length <= 30))
  .withMessage('Up to 15 tags, each at most 30 characters');

const base = (optional) => {
  const req = (chain) => (optional ? chain.optional() : chain);
  return [
    req(body('title')).trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
    req(body('category')).trim().notEmpty().withMessage('Category is required').isLength({ max: 60 }),
    body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description is too long'),
    req(body('content')).isString().trim().notEmpty().withMessage('Content is required').isLength({ max: 100000 }),
    tagsRule,
    body('status').optional().isIn(Object.values(ARTICLE_STATUS)).withMessage('Invalid status'),
  ];
};

export const createArticleRules = base(false);
export const updateArticleRules = [idParam(), ...base(true)];

export const listArticleRules = [
  query('status').optional({ values: 'falsy' }).isIn(Object.values(ARTICLE_STATUS)),
  query('q').optional().isString().isLength({ max: 100 }),
  query('category').optional().isString().isLength({ max: 60 }),
];
