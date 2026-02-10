import ApiError from '../../utils/apiError.js';

export const errorHandler = (err, req, res, next) => {
    console.error('❌ Error Handler Triggered:', {
        name: err.name,
        message: err.message,
        statusCode: err.statusCode,
        errors: err.errors,
        stack: err.stack
    });

    let error = { ...err };
    error.message = err.message;

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        const message = 'Resource not found';
        error = new ApiError(404, message);
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        const message = `${field} already exists`;
        error = new ApiError(400, message);
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map(val => val.message);
        const message = errors.join(', ');
        error = new ApiError(400, message, errors);
    }

    // Express validator errors (from validation middleware)
    if (err.name === 'ValidationError' || (err.errors && Array.isArray(err.errors))) {
        const message = err.message || 'Validation failed';
        error = new ApiError(400, message, err.errors);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        const message = 'Invalid token';
        error = new ApiError(401, message);
    }

    if (err.name === 'TokenExpiredError') {
        const message = 'Token expired';
        error = new ApiError(401, message);
    }

    // If it's already an ApiError
    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            errors: err.errors || null,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }

    // Default error
    res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || 'Server Error',
        ...(process.env.NODE_ENV === 'development' && {
            stack: err.stack,
            error: err
        })
    });
};

export default errorHandler;