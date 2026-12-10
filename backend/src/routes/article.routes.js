import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/article.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as v from '../validators/article.validator.js';
import { idParam } from '../validators/common.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

const editors = authorize(ROLES.ADMIN, ROLES.MANAGER);

router.get('/', v.listArticleRules, validate, ctrl.listArticles);
router.get('/categories', ctrl.listCategories);
router.get('/:id', idParam(), validate, ctrl.getArticle);
router.post('/', editors, v.createArticleRules, validate, ctrl.createArticle);
router.patch('/:id', editors, v.updateArticleRules, validate, ctrl.updateArticle);
router.patch(
  '/:id/publish',
  editors,
  idParam(),
  body('published').isBoolean().withMessage('published must be true or false').toBoolean(),
  validate,
  ctrl.setPublished
);
router.delete('/:id', editors, idParam(), validate, ctrl.deleteArticle);

export default router;
