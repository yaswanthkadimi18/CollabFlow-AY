import express from 'express';
import { body } from 'express-validator';
import {
    register,
    login,
    getMe,
    logout,
    forgotPassword,
    resetPassword
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validation.middleware.js';

const router = express.Router();

// Validation rules
const registerValidation = [
    body('firstName')
        .notEmpty().withMessage('First name is required')
        .trim()
        .isLength({ min: 2 }).withMessage('First name must be at least 2 characters')
        .isLength({ max: 50 }).withMessage('First name cannot exceed 50 characters'),

    body('lastName')
        .notEmpty().withMessage('Last name is required')
        .trim()
        .isLength({ min: 2 }).withMessage('Last name must be at least 2 characters')
        .isLength({ max: 50 }).withMessage('Last name cannot exceed 50 characters'),

    body('userName')
        .notEmpty().withMessage('Username is required')
        .trim()
        .isLength({ min: 3 }).withMessage('Username must be at least 3 characters')
        .isLength({ max: 30 }).withMessage('Username cannot exceed 30 characters')
        .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),

    body('email')
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please enter a valid email')
        .normalizeEmail(),

    body('mobileNumber')
        .notEmpty().withMessage('Mobile number is required')
        .matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit mobile number'),

    body('password')
        .notEmpty().withMessage('Password is required'),

    body('confirmPassword')
        .notEmpty().withMessage('Please confirm your password')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Passwords do not match');
            }
            return true;
        })
];

const loginValidation = [
    body('userName').notEmpty().withMessage('Username/Email is required'),
    body('password').notEmpty().withMessage('Password is required')
];

// Routes
router.post('/register', validate(registerValidation), register);
router.post('/login', validate(loginValidation), login);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);

// Protected routes
router.get('/me', protect, getMe);
router.get('/logout', logout);

export default router;