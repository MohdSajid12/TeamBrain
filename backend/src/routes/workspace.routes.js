import { Router } from 'express';
import * as ctrl from '../controllers/workspace.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import { updateWorkspaceRules } from '../validators/workspace.validator.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

router.get('/', ctrl.getWorkspace);
router.patch('/', authorize(ROLES.ADMIN), updateWorkspaceRules, validate, ctrl.updateWorkspace);
router.put('/logo', authorize(ROLES.ADMIN), uploadImage('logo'), ctrl.uploadLogo);
router.delete('/logo', authorize(ROLES.ADMIN), ctrl.removeLogo);

export default router;
