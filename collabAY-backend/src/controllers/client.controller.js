import Client from '../models/Client.model.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiError from '../../utils/apiError.js';
import ApiResponse from '../../utils/apiResponse.js';

// @desc    Get all clients
// @route   GET /api/clients
// @access  Private
export const getClients = asyncHandler(async (req, res, next) => {
    let query = {};

    // Filter by status if provided
    if (req.query.status) {
        query.status = req.query.status;
    }

    const clients = await Client.find(query)
        .sort('-createdAt');

    res.status(200).json(
        new ApiResponse(200, { clients }, 'Clients retrieved successfully')
    );
});

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
export const getClient = asyncHandler(async (req, res, next) => {
    const client = await Client.findById(req.params.id);

    if (!client) {
        throw new ApiError(404, 'Client not found');
    }

    res.status(200).json(
        new ApiResponse(200, { client }, 'Client retrieved successfully')
    );
});

// @desc    Create client
// @route   POST /api/clients
// @access  Private
export const createClient = asyncHandler(async (req, res, next) => {
    const client = await Client.create({
        ...req.body,
        createdBy: req.user.id
    });

    res.status(201).json(
        new ApiResponse(201, { client }, 'Client created successfully')
    );
});

// @desc    Update client
// @route   PUT /api/clients/:id
// @access  Private
export const updateClient = asyncHandler(async (req, res, next) => {
    let client = await Client.findById(req.params.id);

    if (!client) {
        throw new ApiError(404, 'Client not found');
    }

    client = await Client.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json(
        new ApiResponse(200, { client }, 'Client updated successfully')
    );
});

// @desc    Delete client
// @route   DELETE /api/clients/:id
// @access  Private/Admin
export const deleteClient = asyncHandler(async (req, res, next) => {
    const client = await Client.findById(req.params.id);

    if (!client) {
        throw new ApiError(404, 'Client not found');
    }

    await client.deleteOne();

    res.status(200).json(
        new ApiResponse(200, null, 'Client deleted successfully')
    );
});