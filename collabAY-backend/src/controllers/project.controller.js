// project.controller.js - UPDATED
import asyncHandler from '../../utils/asyncHandler.js';
import ApiError from '../../utils/apiError.js';
import ApiResponse from '../../utils/apiResponse.js';
import Project from '../models/Project.model.js';
import Client from '../models/Client.model.js';
import User from '../models/User.model.js'; // ADD THIS

// @desc    Get all projects
// @route   GET /api/projects
// @access  Private
export const getProjects = asyncHandler(async (req, res, next) => {
    let query = {};

    // Filter by status if provided
    if (req.query.status) {
        query.status = req.query.status;
    }

    // Filter by client if provided
    if (req.query.client) {
        query.client = req.query.client;
    }

    // For non-admin users, only show their projects
    if (req.user.role !== 'admin') {
        query.$or = [
            { manager: req.user.id },
            { 'teamMembers.user': req.user.id }
        ];
    }

    const projects = await Project.find(query)
        .populate('client', 'name company')
        .populate('manager', 'firstName lastName userName avatar')
        .populate('teamMembers.user', 'firstName lastName userName avatar')
        .sort('-createdAt');

    res.status(200).json(
        new ApiResponse(200, { projects }, 'Projects retrieved successfully')
    );
});

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private
export const getProject = asyncHandler(async (req, res, next) => {
    const project = await Project.findById(req.params.id)
        .populate('client', 'name company email phone')
        .populate('manager', 'firstName lastName userName email avatar')
        .populate('teamMembers.user', 'firstName lastName userName email avatar');

    if (!project) {
        throw new ApiError(404, 'Project not found');
    }

    // Check if user has access to this project
    if (req.user.role !== 'admin' &&
        project.manager._id.toString() !== req.user.id.toString() &&
        !project.teamMembers.some(member => member.user._id.toString() === req.user.id.toString())) {
        throw new ApiError(403, 'Not authorized to access this project');
    }

    res.status(200).json(
        new ApiResponse(200, { project }, 'Project retrieved successfully')
    );
});

// @desc    Create project - UPDATED with client handling
// @route   POST /api/projects
// @access  Private
export const createProject = asyncHandler(async (req, res, next) => {
    const { clientId, ...projectData } = req.body;

    let client;

    // If clientId is provided, use it
    if (clientId) {
        client = await Client.findById(clientId);
        if (!client) {
            throw new ApiError(404, 'Client not found');
        }
    } else {
        // Create a default client for the user
        const user = await User.findById(req.user.id);

        // Check if user already has a personal client
        client = await Client.findOne({
            email: user.email,
            createdBy: req.user.id
        });

        if (!client) {
            // Create a new personal client
            client = await Client.create({
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                phone: user.phone || 'Not provided',
                company: user.company || 'Personal Projects',
                industry: 'Personal',
                status: 'active',
                createdBy: req.user.id
            });
        }
    }

    // Create the project with the client
    const project = await Project.create({
        ...projectData,
        client: client._id,
        createdBy: req.user.id,
        manager: req.body.manager || req.user.id
    });

    // Populate the created project
    const populatedProject = await Project.findById(project._id)
        .populate('client', 'name company email')
        .populate('manager', 'firstName lastName userName avatar');

    res.status(201).json(
        new ApiResponse(201, { project: populatedProject }, 'Project created successfully')
    );
});
// @desc    Get clients for dropdown - ADD THIS NEW FUNCTION
// @route   GET /api/projects/clients/dropdown
// @access  Private
export const getClientsForDropdown = asyncHandler(async (req, res, next) => {
    let query = {};

    // For non-admin users, only show their clients
    if (req.user.role !== 'admin') {
        query.$or = [
            { createdBy: req.user.id },
            { isPersonal: true }
        ];
    }

    const clients = await Client.find(query)
        .select('name company email phone isPersonal')
        .sort('name');

    res.status(200).json(
        new ApiResponse(200, { clients }, 'Clients retrieved successfully')
    );
});

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private
export const updateProject = asyncHandler(async (req, res, next) => {
    let project = await Project.findById(req.params.id);

    if (!project) {
        throw new ApiError(404, 'Project not found');
    }

    // Check authorization
    if (req.user.role !== 'admin' && project.manager.toString() !== req.user.id) {
        throw new ApiError(403, 'Not authorized to update this project');
    }

    // Handle client update if provided
    if (req.body.clientId) {
        const client = await Client.findById(req.body.clientId);
        if (!client) {
            throw new ApiError(404, 'Client not found');
        }
        req.body.client = req.body.clientId;
        delete req.body.clientId;
    }

    project = await Project.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json(
        new ApiResponse(200, { project }, 'Project updated successfully')
    );
});

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private/Admin/Manager
export const deleteProject = asyncHandler(async (req, res, next) => {
    const project = await Project.findById(req.params.id);

    if (!project) {
        throw new ApiError(404, 'Project not found');
    }

    // Check authorization
    if (req.user.role !== 'admin' && project.manager.toString() !== req.user.id) {
        throw new ApiError(403, 'Not authorized to delete this project');
    }

    await project.deleteOne();

    res.status(200).json(
        new ApiResponse(200, null, 'Project deleted successfully')
    );
});

// @desc    Add team member to project
// @route   POST /api/projects/:id/team
// @access  Private
export const addTeamMember = asyncHandler(async (req, res, next) => {
    const { userId, role } = req.body;
    const projectId = req.params.id;

    // Find project
    const project = await Project.findById(projectId);

    if (!project) {
        throw new ApiError(404, 'Project not found');
    }

    // Check if user is already a team member
    const isAlreadyMember = project.teamMembers.some(
        member => member.user.toString() === userId
    );

    if (isAlreadyMember) {
        throw new ApiError(400, 'User is already a team member');
    }

    // Add team member
    project.teamMembers.push({
        user: userId,
        role: role || 'developer',
        addedAt: Date.now()
    });

    await project.save();

    // Populate the added member
    const updatedProject = await Project.findById(projectId)
        .populate('teamMembers.user', 'firstName lastName userName avatar email')
        .populate('client', 'name company')
        .populate('manager', 'firstName lastName userName avatar');

    res.status(200).json(
        new ApiResponse(200, { project: updatedProject }, 'Team member added successfully')
    );
});