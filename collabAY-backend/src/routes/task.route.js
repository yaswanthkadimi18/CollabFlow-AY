import express from 'express';
import {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
    assignTask,
    updateTaskStatus,
    addSubtask,
    addComment,
    getTaskComments,
    getTaskAnalytics
} from '../controllers/task.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Basic CRUD
router.route('/')
    .post(createTask)
    .get(getTasks);

router.route('/analytics')
    .get(getTaskAnalytics);

router.route('/:id')
    .get(getTaskById)
    .put(updateTask)
    .delete(deleteTask);

router.route('/:id/assign')
    .post(assignTask);

router.route('/:id/status')
    .put(updateTaskStatus);

router.route('/:id/subtasks')
    .post(addSubtask);

router.route('/:id/comments')
    .get(getTaskComments)
    .post(addComment);

export default router;