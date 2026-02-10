import express from 'express';
import {
    createTeam,
    getTeams,
    getTeamById,
    updateTeam,
    deleteTeam,
    addTeamMember,
    removeTeamMember,
    updateMemberRole,
    getTeamProjects,
    getTeamAnalytics,
    getTeamCalendar
} from '../controllers/team.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Basic CRUD
router.route('/')
    .post(authorize('admin', 'manager'), createTeam)
    .get(getTeams);

router.route('/analytics')
    .get(getTeamAnalytics);

router.route('/:id')
    .get(getTeamById)
    .put(authorize('admin', 'manager'), updateTeam)
    .delete(authorize('admin'), deleteTeam);

router.route('/:id/members')
    .post(authorize('admin', 'manager'), addTeamMember)
    .delete(authorize('admin', 'manager'), removeTeamMember);

router.route('/:id/members/:memberId/role')
    .put(authorize('admin', 'manager'), updateMemberRole);

router.route('/:id/projects')
    .get(getTeamProjects);

router.route('/:id/calendar')
    .get(getTeamCalendar);

export default router;