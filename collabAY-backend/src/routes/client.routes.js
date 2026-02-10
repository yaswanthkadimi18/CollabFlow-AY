import express from 'express';
import {
    getClients,
    getClient,
    createClient,
    updateClient,
    deleteClient
} from '../controllers/client.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/', getClients);
router.get('/:id', getClient);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);

export default router; // ✅ Changed from module.exports = router;