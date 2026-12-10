import { Router } from 'express';
import * as ctrl from '../controllers/profile.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import { authLimiter } from '../middleware/rateLimit.js';
import * as v from '../validators/profile.validator.js';

const router = Router();
router.use(protect);

router.patch('/', v.updateProfileRules, validate, ctrl.updateProfile);
router.put('/avatar', uploadImage('avatar'), ctrl.uploadAvatar);
router.delete('/avatar', ctrl.removeAvatar);
router.put('/password', authLimiter, v.changePasswordRules, validate, ctrl.changePassword);

export default router;
