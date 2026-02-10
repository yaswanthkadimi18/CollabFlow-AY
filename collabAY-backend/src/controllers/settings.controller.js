import User from '../models/User.model.js';
import AuditLog from '../models/AuditLog.model.js';
import bcrypt from 'bcryptjs';
import Integration from '../models/Integration.model.js';
import AppSetting from '../models/Settings.model.js';

// @desc    Get user profile
// @route   GET /api/settings/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password')
            .populate('teams', 'name department')
            .populate('projects', 'name status');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/settings/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
    try {
        const { name, email, phone, department, position, avatar, bio, skills } = req.body;

        // Build update object
        const updateData = {};
        if (name) updateData.name = name;
        if (email) updateData.email = email;
        if (phone) updateData.phone = phone;
        if (department) updateData.department = department;
        if (position) updateData.position = position;
        if (avatar) updateData.avatar = avatar;
        if (bio) updateData.bio = bio;
        if (skills) updateData.skills = skills;

        // Update user
        const user = await User.findByIdAndUpdate(
            req.user.id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        // Log the update
        await AuditLog.create({
            user: req.user.id,
            action: 'update_profile',
            details: 'User updated their profile',
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update notification preferences
// @route   PUT /api/settings/notifications
// @access  Private
export const updateNotificationPreferences = async (req, res, next) => {
    try {
        const { notifications } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { 'settings.notifications': notifications },
            { new: true }
        ).select('settings');

        res.status(200).json({
            success: true,
            data: user.settings.notifications
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update theme preferences
// @route   PUT /api/settings/theme
// @access  Private
export const updateThemePreferences = async (req, res, next) => {
    try {
        const { theme, accentColor, fontSize, reducedMotion } = req.body;

        const updateData = {};
        if (theme) updateData['settings.theme'] = theme;
        if (accentColor) updateData['settings.accentColor'] = accentColor;
        if (fontSize) updateData['settings.fontSize'] = fontSize;
        if (reducedMotion !== undefined) updateData['settings.reducedMotion'] = reducedMotion;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            updateData,
            { new: true }
        ).select('settings');

        res.status(200).json({
            success: true,
            data: user.settings
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update password
// @route   PUT /api/settings/password
// @access  Private
export const updatePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Get user with password
        const user = await User.findById(req.user.id).select('+password');

        // Check current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);

        await user.save();

        // Log the password change
        await AuditLog.create({
            user: req.user.id,
            action: 'change_password',
            details: 'User changed their password',
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            message: 'Password updated successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get app settings
// @route   GET /api/settings/app
// @access  Private (Admin)
export const getAppSettings = async (req, res, next) => {
    try {
        let settings = await AppSetting.findOne();

        if (!settings) {
            // Create default settings if none exist
            settings = await AppSetting.create({
                companyName: 'CollabAY Flow',
                companyLogo: '/logo.png',
                timezone: 'UTC',
                dateFormat: 'MM/DD/YYYY',
                timeFormat: '12h',
                language: 'en',
                allowRegistrations: true,
                requireEmailVerification: false,
                maxFileSize: 10, // MB
                allowedFileTypes: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'],
                sessionTimeout: 24, // hours
                maintenanceMode: false,
                smtp: {
                    host: '',
                    port: 587,
                    secure: false,
                    auth: {
                        user: '',
                        pass: ''
                    }
                }
            });
        }

        res.status(200).json({
            success: true,
            data: settings
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update app settings
// @route   PUT /api/settings/app
// @access  Private (Admin)
export const updateAppSettings = async (req, res, next) => {
    try {
        let settings = await AppSetting.findOne();

        if (!settings) {
            settings = await AppSetting.create(req.body);
        } else {
            settings = await AppSetting.findOneAndUpdate(
                {},
                req.body,
                { new: true, runValidators: true }
            );
        }

        // Log the settings update
        await AuditLog.create({
            user: req.user.id,
            action: 'update_app_settings',
            details: 'Admin updated application settings',
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            data: settings
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get integrations
// @route   GET /api/settings/integrations
// @access  Private
export const getIntegrations = async (req, res, next) => {
    try {
        const integrations = await Integration.find({ user: req.user.id });

        // Mask sensitive data
        const safeIntegrations = integrations.map(integration => ({
            ...integration.toObject(),
            credentials: integration.credentials ? '[HIDDEN]' : null
        }));

        res.status(200).json({
            success: true,
            data: safeIntegrations
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Connect integration
// @route   POST /api/settings/integrations
// @access  Private
export const connectIntegration = async (req, res, next) => {
    try {
        const { type, credentials, settings } = req.body;

        // Check if integration already exists
        const existingIntegration = await Integration.findOne({
            user: req.user.id,
            type
        });

        let integration;
        if (existingIntegration) {
            // Update existing integration
            integration = await Integration.findByIdAndUpdate(
                existingIntegration._id,
                { credentials, settings, isActive: true, lastSynced: Date.now() },
                { new: true }
            );
        } else {
            // Create new integration
            integration = await Integration.create({
                user: req.user.id,
                type,
                credentials,
                settings,
                isActive: true
            });
        }

        // Log the integration
        await AuditLog.create({
            user: req.user.id,
            action: 'connect_integration',
            details: `Connected ${type} integration`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            data: integration
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Disconnect integration
// @route   DELETE /api/settings/integrations
// @access  Private
export const disconnectIntegration = async (req, res, next) => {
    try {
        const { type } = req.body;

        const integration = await Integration.findOneAndUpdate(
            { user: req.user.id, type },
            { isActive: false, credentials: null },
            { new: true }
        );

        if (!integration) {
            return res.status(404).json({
                success: false,
                message: 'Integration not found'
            });
        }

        // Log the disconnection
        await AuditLog.create({
            user: req.user.id,
            action: 'disconnect_integration',
            details: `Disconnected ${type} integration`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            message: 'Integration disconnected successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get backup history
// @route   GET /api/settings/backup
// @access  Private (Admin)
export const getBackupHistory = async (req, res, next) => {
    try {
        const backups = await AuditLog.find({
            action: 'create_backup'
        }).sort('-createdAt');

        res.status(200).json({
            success: true,
            data: backups
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create backup
// @route   POST /api/settings/backup
// @access  Private (Admin)
export const createBackup = async (req, res, next) => {
    try {
        // In a real application, you would:
        // 1. Dump the database
        // 2. Upload to cloud storage
        // 3. Store backup metadata

        // For now, we'll just log it
        const backupLog = await AuditLog.create({
            user: req.user.id,
            action: 'create_backup',
            details: 'Database backup created',
            metadata: {
                timestamp: Date.now(),
                size: 'Simulated backup'
            },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(200).json({
            success: true,
            data: backupLog,
            message: 'Backup created successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get API keys
// @route   GET /api/settings/api-keys
// @access  Private