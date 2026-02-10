import Project from '../models/Project.model.js';
import Task from '../models/Task.model.js';
import User from '../models/User.model.js';
import Client from '../models/Client.model.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/apiResponse.js';

// @desc    Get dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    let projectQuery = {};

    // For non-admin users, only count their projects
    if (userRole === 'employee' || userRole === 'manager') {
        projectQuery.$or = [
            { manager: userId },
            { 'teamMembers.user': userId }
        ];
    }

    const [
        activeProjects,
        totalProjects,
        tasksCompleted,
        upcomingTasks,
        totalClients,
        teamMembers
    ] = await Promise.all([
        // Active projects count
        Project.countDocuments({ ...projectQuery, status: 'in_progress' }),

        // Total projects count
        Project.countDocuments(projectQuery),

        // Tasks completed
        Task.countDocuments({
            status: 'completed',
            assignedTo: userId
        }),

        // Upcoming tasks
        Task.find({
            assignedTo: userId,
            dueDate: { $gte: new Date() },
            status: { $ne: 'completed' }
        }).sort('dueDate').limit(5).populate('project', 'name'),

        // Total clients
        Client.countDocuments(),

        // Team members count (if user is manager or admin)
        userRole === 'admin' ? User.countDocuments({ role: 'employee' }) : 0
    ]);

    res.status(200).json(
        new ApiResponse(200, {
            stats: {
                activeProjects,
                totalProjects,
                tasksCompleted,
                totalClients,
                teamMembers,
                productivity: Math.round((tasksCompleted / (tasksCompleted + upcomingTasks.length)) * 100) || 0
            },
            upcomingTasks
        }, 'Dashboard stats retrieved successfully')
    );
});

// @desc    Get user's projects
// @route   GET /api/dashboard/projects
// @access  Private
export const getUserProjects = asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = {};

    if (userRole === 'employee' || userRole === 'manager') {
        query.$or = [
            { manager: userId },
            { 'teamMembers.user': userId }
        ];
    }

    const projects = await Project.find(query)
        .populate('client', 'name company')
        .populate('manager', 'firstName lastName userName avatar')
        .sort('-createdAt')
        .limit(10);

    res.status(200).json(
        new ApiResponse(200, { projects }, 'Projects retrieved successfully')
    );
});

// @desc    Get user's tasks
// @route   GET /api/dashboard/tasks
// @access  Private
export const getUserTasks = asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const { status } = req.query;

    let query = { assignedTo: userId };

    if (status) {
        query.status = status;
    }

    const tasks = await Task.find(query)
        .populate('project', 'name')
        .sort('dueDate')
        .limit(20);

    res.status(200).json(
        new ApiResponse(200, { tasks }, 'Tasks retrieved successfully')
    );
});