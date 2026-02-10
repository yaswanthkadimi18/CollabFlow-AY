import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { getActionRingItems } from '../controllers/action.controller.js';

const router = express.Router();

router.use(protect);

router.get('/', getActionRingItems);

export default router;