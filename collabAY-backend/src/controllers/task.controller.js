
import Project from '../models/Project.model.js';
import Task from '../models/Task.model.js';
import User from '../models/User.model.js';

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req, res, next) => {
    try {
        const { projectId, title, description, dueDate, priority, assignedTo } = req.body;

        // Check if project exists
        const project = await Project.findById(projectId);
        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        // Create task
        const task = await Task.create({
            title,
            description,
            project: projectId,
            dueDate,
            priority: priority || 'medium',
            status: 'todo',
            createdBy: req.user.id,
            assignedTo: assignedTo || [],
            ...req.body
        });

        // Add task to project
        project.tasks.push(task._id);
        await project.save();

        res.status(201).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
export const getTasks = async (req, res, next) => {
    try {
        const {
            projectId,
            status,
            priority,
            assignedTo,
            dueDateFrom,
            dueDateTo,
            page = 1,
            limit = 20,
            sort = '-createdAt'
        } = req.query;

        // Build filter
        const filter = {};

        if (projectId) filter.project = projectId;
        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        if (assignedTo) filter.assignedTo = assignedTo;

        // Date range filter
        if (dueDateFrom || dueDateTo) {
            filter.dueDate = {};
            if (dueDateFrom) filter.dueDate.$gte = new Date(dueDateFrom);
            if (dueDateTo) filter.dueDate.$lte = new Date(dueDateTo);
        }

        // Get tasks assigned to user or created by user
        if (req.user.role !== 'admin') {
            filter.$or = [
                { assignedTo: req.user.id },
                { createdBy: req.user.id },
                { project: { $in: await Project.find({ team: { $in: req.user.team } }).select('_id') } }
            ];
        }

        // Pagination
        const skip = (page - 1) * limit;

        // Get tasks with populated fields
        const tasks = await Task.find(filter)
            .populate('project', 'name status')
            .populate('createdBy', 'name email avatar')
            .populate('assignedTo', 'name email avatar')
            .populate('comments.user', 'name avatar')
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit));

        // Get total count
        const total = await Task.countDocuments(filter);

        res.status(200).json({
            success: true,
            count: tasks.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            data: tasks
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get task by ID
// @route   GET /api/tasks/:id
// @access  Private
export const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate('project', 'name status')
            .populate('createdBy', 'name email avatar')
            .populate('assignedTo', 'name email avatar')
            .populate('comments.user', 'name avatar')
            .populate('subtasks.assignedTo', 'name avatar');

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req, res, next) => {
    try {
        let task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        // Check permission
        if (task.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this task'
            });
        }

        // Update task
        task = await Task.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: Date.now() },
            { new: true, runValidators: true }
        )
            .populate('project', 'name status')
            .populate('createdBy', 'name email avatar')
            .populate('assignedTo', 'name email avatar');

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        // Check permission
        if (task.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this task'
            });
        }

        // Remove task from project
        await Project.findByIdAndUpdate(task.project, {
            $pull: { tasks: task._id }
        });

        await task.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Task deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Assign task to users
// @route   POST /api/tasks/:id/assign
// @access  Private
export const assignTask = async (req, res, next) => {
    try {
        const { userIds } = req.body;

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        // Validate users exist
        const users = await User.find({ _id: { $in: userIds } });
        if (users.length !== userIds.length) {
            return res.status(400).json({
                success: false,
                message: 'Some users not found'
            });
        }

        task.assignedTo = userIds;
        await task.save();

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update task status
// @route   PUT /api/tasks/:id/status
// @access  Private
export const updateTaskStatus = async (req, res, next) => {
    try {
        const { status } = req.body;

        const validStatuses = ['todo', 'in-progress', 'review', 'completed'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
            });
        }

        const task = await Task.findByIdAndUpdate(
            req.params.id,
            {
                status,
                ...(status === 'completed' && { completedAt: Date.now() })
            },
            { new: true }
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add subtask
// @route   POST /api/tasks/:id/subtasks
// @access  Private
export const addSubtask = async (req, res, next) => {
    try {
        const { title, assignedTo, dueDate } = req.body;

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        const subtask = {
            title,
            assignedTo,
            dueDate,
            status: 'todo',
            createdAt: Date.now()
        };

        task.subtasks.push(subtask);
        await task.save();

        res.status(201).json({
            success: true,
            data: subtask
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
export const addComment = async (req, res, next) => {
    try {
        const { content } = req.body;

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        const comment = {
            user: req.user.id,
            content,
            createdAt: Date.now()
        };

        task.comments.push(comment);
        await task.save();

        res.status(201).json({
            success: true,
            data: comment
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get task comments
// @route   GET /api/tasks/:id/comments
// @access  Private
export const getTaskComments = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate('comments.user', 'name avatar')
            .select('comments');

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        res.status(200).json({
            success: true,
            data: task.comments
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get task analytics
// @route   GET /api/tasks/analytics
// @access  Private
export const getTaskAnalytics = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Build filter based on user role
        let filter = {};
        if (req.user.role !== 'admin') {
            filter.$or = [
                { assignedTo: userId },
                { createdBy: userId }
            ];
        }

        // Get task counts by status
        const taskCounts = await Task.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get priority distribution
        const priorityDistribution = await Task.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Get overdue tasks
        const overdueTasks = await Task.countDocuments({
            ...filter,
            status: { $ne: 'completed' },
            dueDate: { $lt: new Date() }
        });

        // Get completion rate
        const totalTasks = await Task.countDocuments(filter);
        const completedTasks = await Task.countDocuments({ ...filter, status: 'completed' });
        const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

        // Get tasks by project
        const tasksByProject = await Task.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: '$project',
                    count: { $sum: 1 },
                    completed: {
                        $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                    }
                }
            },
            {
                $lookup: {
                    from: 'projects',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'project'
                }
            },
            { $unwind: '$project' },
            {
                $project: {
                    project: '$project.name',
                    count: 1,
                    completed: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                taskCounts,
                priorityDistribution,
                overdueTasks,
                totalTasks,
                completedTasks,
                completionRate: Math.round(completionRate * 100) / 100,
                tasksByProject
            }
        });
    } catch (error) {
        next(error);
    }
};