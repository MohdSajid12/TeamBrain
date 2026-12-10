import { Router } from 'express';
import * as ctrl from '../controllers/member.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as v from '../validators/member.validator.js';
import { idParam } from '../validators/common.js';
import { ROLES } from '../config/constants.js';

const router = Router();
router.use(protect);

const adminOnly = authorize(ROLES.ADMIN);

router.get('/', ctrl.listMembers);
router.post('/', adminOnly, v.addMemberRules, validate, ctrl.addMember);

router.get('/invitations', adminOnly, ctrl.listInvitations);
router.post('/invitations', adminOnly, v.inviteRules, validate, ctrl.inviteMember);
router.delete('/invitations/:id', adminOnly, idParam(), validate, ctrl.revokeInvitation);

router.patch('/:id/role', adminOnly, v.updateRoleRules, validate, ctrl.updateRole);
router.patch('/:id/status', adminOnly, v.updateStatusRules, validate, ctrl.updateStatus);
router.delete('/:id', adminOnly, idParam(), validate, ctrl.removeMember);

export default router;
