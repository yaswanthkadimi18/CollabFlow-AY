import { validationResult } from 'express-validator';
import ApiError from '../../utils/apiError.js';

export const validate = (validations) => {
    return async (req, res, next) => {
        try {
            // Run all validations
            await Promise.all(validations.map(validation => validation.run(req)));

            // Check for validation errors
            const errors = validationResult(req);

            if (!errors.isEmpty()) {
                // Format errors properly
                const formattedErrors = errors.array().map(err => ({
                    field: err.param,
                    message: err.msg,
                    value: err.value
                }));

                throw new ApiError(400, 'Validation failed', formattedErrors);
            }

            // If no errors, continue
            next();

        } catch (error) {
            // Pass error to error handler
            next(error);
        }
    };
};

export default { validate };