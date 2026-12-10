import { Router } from 'express';
import * as ctrl from '../controllers/folder.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as v from '../validators/folder.validator.js';
import { idParam } from '../validators/common.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

const editors = authorize(ROLES.ADMIN, ROLES.MANAGER);

router.get('/', ctrl.listFolders);
router.get('/:id', idParam(), validate, ctrl.getFolder);
router.post('/', editors, v.createFolderRules, validate, ctrl.createFolder);
router.patch('/:id', editors, v.updateFolderRules, validate, ctrl.updateFolder);
router.delete('/:id', editors, idParam(), validate, ctrl.deleteFolder);

export default router;
