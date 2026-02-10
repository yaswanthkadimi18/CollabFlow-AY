import ApiError from '../../utils/apiError.js';
import ApiResponse from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';
import User from '../models/User.model.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

// Send Token Response
const sendTokenResponse = (user, statusCode, res) => {
    const token = generateToken(user._id);

    res.status(statusCode).json(
        new ApiResponse(
            statusCode,
            {
                token,
                user: user.getUserData()
            },
            'Login successful'
        )
    );
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res, next) => {
    console.log('📝 Registration request body:', req.body);

    const {
        firstName,
        lastName,
        userName,
        email,
        mobileNumber,
        password,
        role,
        jobTitle,
        department
    } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({
        $or: [{ email }, { userName }]
    });

    if (existingUser) {
        throw new ApiError(400, 'User already exists with this email or username');
    }

    // Create user
    const user = await User.create({
        firstName,
        lastName,
        userName,
        email,
        mobileNumber,
        password,
        role: role || 'employee',
        jobTitle: jobTitle || '',
        department: department || 'General'
    });

    console.log('✅ User created:', user._id);

    sendTokenResponse(user, 201, res);
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res, next) => {
    const { userName, password } = req.body;

    // Validate input
    if (!userName || !password) {
        throw new ApiError(400, 'Please provide username/email and password');
    }

    // Find user
    const user = await User.findOne({
        $or: [{ email: userName }, { userName: userName }]
    }).select('+password');

    if (!user) {
        throw new ApiError(401, 'Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
        throw new ApiError(401, 'Account is deactivated. Please contact administrator.');
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
        throw new ApiError(401, 'Invalid credentials');
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save();

    sendTokenResponse(user, 200, res);
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    res.status(200).json(
        new ApiResponse(200, { user: user.getUserData() }, 'User retrieved successfully')
    );
});

// @desc    Logout user
// @route   GET /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req, res, next) => {
    res.status(200).json(
        new ApiResponse(200, null, 'Logged out successfully')
    );
});

// @desc    Forgot password
// @route   POST /api/auth/forgotpassword
// @access  Public
export const forgotPassword = asyncHandler(async (req, res, next) => {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
        throw new ApiError(404, 'User not found with this email');
    }

    // Get reset token
    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/resetpassword/${resetToken}`;

    // Note: You need to implement sendEmail function
    console.log('Password reset URL:', resetUrl);

    res.status(200).json(
        new ApiResponse(200, null, 'Password reset email sent')
    );
});

// @desc    Reset password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
export const resetPassword = asyncHandler(async (req, res, next) => {
    // Get hashed token
    const resetPasswordToken = crypto
        .createHash('sha256')
        .update(req.params.resettoken)
        .digest('hex');

    const user = await User.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
        throw new ApiError(400, 'Invalid or expired token');
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res);
});