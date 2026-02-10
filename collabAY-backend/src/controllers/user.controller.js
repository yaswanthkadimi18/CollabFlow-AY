import User from '../models/User.model.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiError from '../../utils/apiError.js';
import ApiResponse from '../../utils/apiResponse.js';

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req, res, next) => {
    const users = await User.find({}).select('-password');

    res.status(200).json(
        new ApiResponse(200, { users }, 'Users retrieved successfully')
    );
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
export const getUser = asyncHandler(async (req, res, next) => {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    res.status(200).json(
        new ApiResponse(200, { user }, 'User retrieved successfully')
    );
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
export const updateUser = asyncHandler(async (req, res, next) => {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    }).select('-password');

    res.status(200).json(
        new ApiResponse(200, { user }, 'User updated successfully')
    );
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = asyncHandler(async (req, res, next) => {
    await User.findByIdAndDelete(req.params.id);

    res.status(200).json(
        new ApiResponse(200, null, 'User deleted successfully')
    );
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res, next) => {
    const fieldsToUpdate = {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        mobileNumber: req.body.mobileNumber,
        jobTitle: req.body.jobTitle,
        department: req.body.department
    };

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
        new: true,
        runValidators: true
    }).select('-password');

    res.status(200).json(
        new ApiResponse(200, { user }, 'Profile updated successfully')
    );
});

// @desc    Upload avatar
// @route   POST /api/users/avatar
// @access  Private
export const uploadAvatar = asyncHandler(async (req, res, next) => {
    if (!req.file) {
        throw new ApiError(400, 'Please upload a file');
    }

    const user = await User.findByIdAndUpdate(
        req.user.id,
        { avatar: `/uploads/${req.file.filename}` },
        { new: true }
    ).select('-password');

    res.status(200).json(
        new ApiResponse(200, { user }, 'Avatar uploaded successfully')
    );
});