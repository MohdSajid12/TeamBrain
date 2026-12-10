import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import authRoutes from './auth.routes.js';
import workspaceRoutes from './workspace.routes.js';
import profileRoutes from './profile.routes.js';
import memberRoutes from './member.routes.js';
import documentRoutes from './document.routes.js';
import folderRoutes from './folder.routes.js';
import articleRoutes from './article.routes.js';
import { listActivities } from '../controllers/activity.controller.js';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { globalSearch } from '../controllers/search.controller.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

router.use('/auth', authRoutes);
router.use('/workspace', workspaceRoutes);
router.use('/profile', profileRoutes);
router.use('/members', memberRoutes);
router.use('/documents', documentRoutes);
router.use('/folders', folderRoutes);
router.use('/articles', articleRoutes);
router.get('/activities', protect, listActivities);
router.get('/dashboard', protect, getDashboard);
router.get('/search', protect, globalSearch);

export default router;
