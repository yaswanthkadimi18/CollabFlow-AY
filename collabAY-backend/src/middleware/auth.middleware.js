import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';

// Protect routes
export const protect = asyncHandler(async (req, res, next) => {
    let token;

    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        throw new ApiError(401, 'Not authorized to access this route');
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from database
        const user = await User.findById(decoded.id);

        if (!user) {
            throw new ApiError(401, 'User not found');
        }

        if (!user.isActive) {
            throw new ApiError(401, 'Account is deactivated');
        }

        req.user = user;
        next();
    } catch (error) {
        throw new ApiError(401, 'Not authorized to access this route');
    }
});

// Grant access to specific roles
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            throw new ApiError(403, `User role ${req.user.role} is not authorized to access this route`);
        }
        next();
    };
};

// Optional: Add admin and manager specific middleware
export const admin = (req, res, next) => {
    return authorize('admin')(req, res, next);
};

export const manager = (req, res, next) => {
    return authorize('manager', 'admin')(req, res, next);
};

export default {
    protect,
    authorize,
    admin,
    manager
};