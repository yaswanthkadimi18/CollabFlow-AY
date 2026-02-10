import express from 'express';
import {
    getCalendarEvents,
    createCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    getEventById,
    syncWithExternalCalendar,
    getAvailability,
    createRecurringEvent,
    getUpcomingEvents
} from '../controllers/calender.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Basic CRUD
router.route('/')
    .get(getCalendarEvents)
    .post(createCalendarEvent);

router.route('/upcoming')
    .get(getUpcomingEvents);

router.route('/availability')
    .get(getAvailability);

router.route('/sync')
    .post(syncWithExternalCalendar);

router.route('/recurring')
    .post(createRecurringEvent);

router.route('/:id')
    .get(getEventById)
    .put(updateCalendarEvent)
    .delete(deleteCalendarEvent);

export default router;