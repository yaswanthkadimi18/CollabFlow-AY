import express from 'express';
import {
    getUserProfile,
    updateUserProfile,
    updateNotificationPreferences,
    updateThemePreferences,
    updatePassword,
    getAppSettings,
    updateAppSettings,
    getIntegrations,
    connectIntegration,
    disconnectIntegration,
    getBackupHistory,
    createBackup
} from '../controllers/settings.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// User settings
router.route('/profile')
    .get(getUserProfile)
    .put(updateUserProfile);

router.route('/notifications')
    .put(updateNotificationPreferences);

router.route('/theme')
    .put(updateThemePreferences);

router.route('/password')
    .put(updatePassword);

// App settings (admin only)
router.route('/app')
    .get(authorize('admin'), getAppSettings)
    .put(authorize('admin'), updateAppSettings);

// Integrations
router.route('/integrations')
    .get(getIntegrations)
    .post(connectIntegration)
    .delete(disconnectIntegration);

// Backup (admin only)
router.route('/backup')
    .get(authorize('admin'), getBackupHistory)
    .post(authorize('admin'), createBackup);

export default router;