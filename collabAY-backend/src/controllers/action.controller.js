import Project from '../models/Project.model.js';
import Task from '../models/Task.model.js';
import User from '../models/User.model.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/apiResponse.js';

// @desc    Get user's action ring items
// @route   GET /api/action-ring
// @access  Private
export const getActionRingItems = asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Fetch dynamic data for actions
    const [
        userProjectCount,
        activeProjectCount,
        pendingTasksCount,
        upcomingTasksCount,
        teamMemberCount,
        overdueTasksCount
    ] = await Promise.all([
        // Total projects user is involved in
        Project.countDocuments({
            $or: [
                { manager: userId },
                { 'teamMembers.user': userId }
            ]
        }),

        // Active projects
        Project.countDocuments({
            $or: [
                { manager: userId },
                { 'teamMembers.user': userId }
            ],
            status: 'in_progress'
        }),

        // Pending tasks
        Task.countDocuments({
            assignedTo: userId,
            status: { $ne: 'completed' }
        }),

        // Upcoming tasks (due in next 7 days)
        Task.countDocuments({
            assignedTo: userId,
            dueDate: {
                $gte: new Date(),
                $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            },
            status: { $ne: 'completed' }
        }),

        // Team members count (for admin/manager)
        userRole === 'admin' || userRole === 'manager'
            ? Project.aggregate([
                { $match: { manager: userId } },
                { $unwind: '$teamMembers' },
                { $group: { _id: null, count: { $sum: 1 } } }
            ]).then(result => result[0]?.count || 0)
            : Promise.resolve(0),

        // Overdue tasks
        Task.countDocuments({
            assignedTo: userId,
            dueDate: { $lt: new Date() },
            status: { $ne: 'completed' }
        })
    ]);

    // Define all possible actions with dynamic data
    const allPossibleActions = [
        {
            id: 1,
            name: 'Projects',
            icon: 'fas fa-folder',
            color: 'text-emerald-500',
            bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
            path: '/projects',
            roles: ['admin', 'manager', 'employee'],
            description: userProjectCount > 0
                ? `${activeProjectCount} active, ${userProjectCount} total`
                : 'Create new project',
            badgeCount: activeProjectCount,
            priority: 1,
            showAlways: true
        },
        {
            id: 2,
            name: 'Tasks',
            icon: 'fas fa-tasks',
            color: 'text-amber-500',
            bgColor: 'bg-amber-100 dark:bg-amber-900/30',
            path: '/tasks',
            roles: ['admin', 'manager', 'employee'],
            description: pendingTasksCount > 0
                ? `${pendingTasksCount} pending (${overdueTasksCount} overdue)`
                : 'No pending tasks',
            badgeCount: overdueTasksCount > 0 ? overdueTasksCount : pendingTasksCount,
            priority: 2,
            showAlways: true
        },
        {
            id: 3,
            name: 'Calendar',
            icon: 'fas fa-calendar-alt',
            color: 'text-rose-500',
            bgColor: 'bg-rose-100 dark:bg-rose-900/30',
            path: '/calendar',
            roles: ['admin', 'manager', 'employee'],
            description: upcomingTasksCount > 0
                ? `${upcomingTasksCount} upcoming tasks`
                : 'View schedule',
            badgeCount: upcomingTasksCount,
            priority: 3,
            showCondition: upcomingTasksCount > 0 || userRole === 'admin' || userRole === 'manager'
        },
        {
            id: 4,
            name: 'Team',
            icon: 'fas fa-users',
            color: 'text-violet-500',
            bgColor: 'bg-violet-100 dark:bg-violet-900/30',
            path: '/team',
            roles: ['admin', 'manager'],
            description: teamMemberCount > 0
                ? `Manage ${teamMemberCount} team members`
                : 'Add team members',
            badgeCount: teamMemberCount,
            priority: 4,
            showCondition: userRole === 'admin' || userRole === 'manager'
        },
        {
            id: 5,
            name: 'Analytics',
            icon: 'fas fa-chart-line',
            color: 'text-indigo-500',
            bgColor: 'bg-indigo-100 dark:bg-indigo-900/30',
            path: '/analytics',
            roles: ['admin', 'manager'],
            description: 'View project analytics',
            badgeCount: 0,
            priority: 5,
            showCondition: userRole === 'admin' || userRole === 'manager'
        },
        {
            id: 6,
            name: 'Reports',
            icon: 'fas fa-chart-bar',
            color: 'text-cyan-500',
            bgColor: 'bg-cyan-100 dark:bg-cyan-900/30',
            path: '/reports',
            roles: ['admin', 'manager'],
            description: 'Generate reports',
            badgeCount: 0,
            priority: 6,
            showCondition: userRole === 'admin' || userRole === 'manager'
        },
        {
            id: 7,
            name: 'Clients',
            icon: 'fas fa-building',
            color: 'text-blue-500',
            bgColor: 'bg-blue-100 dark:bg-blue-900/30',
            path: '/clients',
            roles: ['admin', 'manager'],
            description: 'Manage clients',
            badgeCount: 0,
            priority: 7,
            showCondition: userRole === 'admin' || userRole === 'manager'
        },
        {
            id: 9,
            name: 'Settings',
            icon: 'fas fa-cog',
            color: 'text-gray-500',
            bgColor: 'bg-gray-100 dark:bg-gray-800',
            path: '/settings/profile',
            roles: ['admin', 'manager', 'employee'],
            description: 'Account settings',
            badgeCount: 0,
            priority: 9,
            showAlways: true
        }
    ];

    // Filter actions based on user role and conditions
    const filteredActions = allPossibleActions.filter(action => {
        // Check if user role is allowed
        if (!action.roles.includes(userRole)) {
            return false;
        }

        // Check if action should always show
        if (action.showAlways) {
            return true;
        }

        // Check conditional show
        if (action.showCondition !== undefined) {
            return action.showCondition;
        }

        return true;
    });

    // Sort by priority
    filteredActions.sort((a, b) => a.priority - b.priority);

    res.status(200).json(
        new ApiResponse(200, {
            actions: filteredActions,
            userRole,
            summary: {
                totalProjects: userProjectCount,
                activeProjects: activeProjectCount,
                pendingTasks: pendingTasksCount,
                upcomingTasks: upcomingTasksCount,
                overdueTasks: overdueTasksCount,
                teamMembers: teamMemberCount
            }
        }, 'Action ring items retrieved successfully')
    );
});