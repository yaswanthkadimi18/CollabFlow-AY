import Team from '../models/Team.model.js';
import User from '../models/User.model.js';
import Project from '../models/Project.model.js';
import Task from '../models/Task.model.js';

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private (Admin/Manager)
export const createTeam = async (req, res, next) => {
    try {
        const { name, description, department, manager } = req.body;

        // Check if team name already exists
        const existingTeam = await Team.findOne({ name });
        if (existingTeam) {
            return res.status(400).json({
                success: false,
                message: 'Team name already exists'
            });
        }

        // Create team
        const team = await Team.create({
            name,
            description,
            department,
            manager: manager || req.user.id,
            createdBy: req.user.id,
            members: [
                {
                    user: manager || req.user.id,
                    role: 'manager',
                    joinedAt: Date.now()
                }
            ]
        });

        // Update user's team reference if adding manager
        if (manager && manager !== req.user.id) {
            await User.findByIdAndUpdate(manager, {
                $push: { teams: team._id }
            });
        }

        res.status(201).json({
            success: true,
            data: team
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private
export const getTeams = async (req, res, next) => {
    try {
        const {
            department,
            manager,
            page = 1,
            limit = 20,
            sort = '-createdAt'
        } = req.query;

        // Build filter
        const filter = {};

        if (department) filter.department = department;
        if (manager) filter.manager = manager;

        // For non-admin users, only show teams they're a member of
        if (req.user.role !== 'admin') {
            filter.$or = [
                { manager: req.user.id },
                { 'members.user': req.user.id }
            ];
        }

        // Pagination
        const skip = (page - 1) * limit;

        // Get teams with populated fields
        const teams = await Team.find(filter)
            .populate('manager', 'name email avatar')
            .populate('members.user', 'name email avatar role')
            .populate('createdBy', 'name email')
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));

        // Get total count
        const total = await Team.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: teams.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            data: teams
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get team by ID
// @route   GET /api/teams/:id
// @access  Private
export const getTeamById = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id)
            .populate('manager', 'name email avatar phone department')
            .populate('members.user', 'name email avatar role department skills')
            .populate('createdBy', 'name email')
            .populate('projects', 'name status description dueDate');

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Check if user has access to this team
        if (req.user.role !== 'admin' &&
            team.manager._id.toString() !== req.user.id &&
            !team.members.some(member => member.user._id.toString() === req.user.id)) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this team'
            });
        }

        res.status(200).json({
            success: true,
            data: team
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private (Admin/Manager)
export const updateTeam = async (req, res, next) => {
    try {
        let team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Check permission
        if (team.manager.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this team'
            });
        }

        // Update team
        team = await Team.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: Date.now() },
            { new: true, runValidators: true }
        )
            .populate('manager', 'name email avatar')
            .populate('members.user', 'name email avatar role');

        res.status(200).json({
            success: true,
            data: team
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private (Admin)
export const deleteTeam = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Remove team from all users
        await User.updateMany(
            { teams: team._id },
            { $pull: { teams: team._id } }
        );

        // Update projects to remove team reference
        await Project.updateMany(
            { team: team._id },
            { $unset: { team: '' } }
        );

        await team.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Team deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add team member
// @route   POST /api/teams/:id/members
// @access  Private (Admin/Manager)
export const addTeamMember = async (req, res, next) => {
    try {
        const { userId, role = 'member' } = req.body;

        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Check permission
        if (team.manager.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to add members'
            });
        }

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if user is already a member
        const isAlreadyMember = team.members.some(member =>
            member.user.toString() === userId
        );

        if (isAlreadyMember) {
            return res.status(400).json({
                success: false,
                message: 'User is already a team member'
            });
        }

        // Add member to team
        team.members.push({
            user: userId,
            role,
            joinedAt: Date.now()
        });

        // Update user's teams array
        user.teams.push(team._id);
        await user.save();

        await team.save();

        res.status(200).json({
            success: true,
            data: team.members[team.members.length - 1]
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Remove team member
// @route   DELETE /api/teams/:id/members
// @access  Private (Admin/Manager)
export const removeTeamMember = async (req, res, next) => {
    try {
        const { userId } = req.body;

        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Check permission
        if (team.manager.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to remove members'
            });
        }

        // Can't remove manager
        if (team.manager.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot remove team manager. Transfer manager role first.'
            });
        }

        // Remove member from team
        team.members = team.members.filter(member =>
            member.user.toString() !== userId
        );

        // Remove team from user's teams array
        await User.findByIdAndUpdate(userId, {
            $pull: { teams: team._id }
        });

        await team.save();

        res.status(200).json({
            success: true,
            message: 'Member removed successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update member role
// @route   PUT /api/teams/:id/members/:memberId/role
// @access  Private (Admin/Manager)
export const updateMemberRole = async (req, res, next) => {
    try {
        const { role } = req.body;

        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Check permission
        if (team.manager.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update roles'
            });
        }

        // Find member and update role
        const memberIndex = team.members.findIndex(member =>
            member.user.toString() === req.params.memberId
        );

        if (memberIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Member not found in team'
            });
        }

        team.members[memberIndex].role = role;
        await team.save();

        res.status(200).json({
            success: true,
            data: team.members[memberIndex]
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get team projects
// @route   GET /api/teams/:id/projects
// @access  Private
export const getTeamProjects = async (req, res, next) => {
    try {
        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Get projects for this team
        const projects = await Project.find({ team: team._id })
            .populate('createdBy', 'name avatar')
            .populate('tasks', 'title status priority dueDate')
            .sort('-createdAt');

        res.status(200).json({
            success: true,
            data: projects
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get team analytics
// @route   GET /api/teams/analytics
// @access  Private
export const getTeamAnalytics = async (req, res, next) => {
    try {
        // Get teams the user is a member of or manages
        let teamFilter = {};
        if (req.user.role !== 'admin') {
            teamFilter.$or = [
                { manager: req.user.id },
                { 'members.user': req.user.id }
            ];
        }

        const teams = await Team.find(teamFilter).select('_id name');

        // Get team statistics
        const teamStats = await Promise.all(teams.map(async (team) => {
            // Count team members
            const memberCount = await Team.findById(team._id)
                .then(t => t.members.length);

            // Count projects
            const projectCount = await Project.countDocuments({ team: team._id });

            // Count tasks
            const taskCount = await Task.countDocuments({
                project: { $in: await Project.find({ team: team._id }).select('_id') }
            });

            // Get completion rate
            const completedTasks = await Task.countDocuments({
                project: { $in: await Project.find({ team: team._id }).select('_id') },
                status: 'completed'
            });

            const completionRate = taskCount > 0 ? (completedTasks / taskCount) * 100 : 0;

            return {
                teamId: team._id,
                teamName: team.name,
                memberCount,
                projectCount,
                taskCount,
                completedTasks,
                completionRate: Math.round(completionRate * 100) / 100
            };
        }));

        // Overall statistics
        const totalTeams = teams.length;
        const totalMembers = teamStats.reduce((sum, stat) => sum + stat.memberCount, 0);
        const totalProjects = teamStats.reduce((sum, stat) => sum + stat.projectCount, 0);
        const totalTasks = teamStats.reduce((sum, stat) => sum + stat.taskCount, 0);

        res.status(200).json({
            success: true,
            data: {
                totalTeams,
                totalMembers,
                totalProjects,
                totalTasks,
                teams: teamStats,
                topPerformingTeams: teamStats
                    .sort((a, b) => b.completionRate - a.completionRate)
                    .slice(0, 5)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get team calendar
// @route   GET /api/teams/:id/calendar
// @access  Private
export const getTeamCalendar = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;

        const team = await Team.findById(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        // Get team projects
        const projects = await Project.find({ team: team._id }).select('_id');

        // Get project deadlines
        const projectDeadlines = await Project.find({
            _id: { $in: projects.map(p => p._id) },
            dueDate: { $gte: new Date(startDate), $lte: new Date(endDate) }
        }).select('name dueDate status');

        // Get task deadlines
        const taskDeadlines = await Task.find({
            project: { $in: projects.map(p => p._id) },
            dueDate: { $gte: new Date(startDate), $lte: new Date(endDate) }
        })
            .populate('project', 'name')
            .select('title dueDate status priority project');

        // Get team members' availability/leave
        const teamMembers = await User.find({
            teams: team._id
        }).select('name email');

        // Format calendar events
        const events = [
            ...projectDeadlines.map(project => ({
                id: project._id,
                title: `Project: ${project.name}`,
                start: project.dueDate,
                end: project.dueDate,
                type: 'project',
                status: project.status,
                color: project.status === 'completed' ? '#10b981' : '#f59e0b'
            })),
            ...taskDeadlines.map(task => ({
                id: task._id,
                title: `Task: ${task.title}`,
                start: task.dueDate,
                end: task.dueDate,
                type: 'task',
                projectId: task.project._id,
                projectName: task.project.name,
                status: task.status,
                priority: task.priority,
                color: task.priority === 'urgent' ? '#ef4444' :
                    task.priority === 'high' ? '#f97316' :
                        task.priority === 'medium' ? '#eab308' : '#22c55e'
            }))
        ];

        res.status(200).json({
            success: true,
            data: {
                events,
                teamMembers
            }
        });
    } catch (error) {
        next(error);
    }
};