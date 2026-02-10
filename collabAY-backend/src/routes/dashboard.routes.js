import express from 'express';
import {
    getDashboardStats,
    getUserProjects,
    getUserTasks
} from '../controllers/dashboard.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/projects', getUserProjects);
router.get('/tasks', getUserTasks);

export default router;