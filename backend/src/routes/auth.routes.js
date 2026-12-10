import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import * as v from '../validators/auth.validator.js';

const router = Router();

router.post('/signup', authLimiter, v.signupRules, validate, ctrl.signup);
router.post('/login', authLimiter, v.loginRules, validate, ctrl.login);
router.post('/forgot-password', authLimiter, v.forgotPasswordRules, validate, ctrl.forgotPassword);
router.post('/reset-password/:token', authLimiter, v.resetPasswordRules, validate, ctrl.resetPassword);
router.get('/invitations/:token', v.invitationTokenRule, validate, ctrl.getInvitation);
router.post('/invitations/:token/accept', authLimiter, v.acceptInvitationRules, validate, ctrl.acceptInvitation);
router.get('/me', protect, ctrl.me);

export default router;
