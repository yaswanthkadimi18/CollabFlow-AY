import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'API key name is required'],
        trim: true
    },
    keyHash: {
        type: String,
        required: true,
        unique: true
    },
    permissions: [{
        type: String,
        enum: ['read', 'write', 'delete', 'admin']
    }],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lastUsed: Date,
    usageCount: {
        type: Number,
        default: 0
    },
    expiresAt: Date,
    isActive: {
        type: Boolean,
        default: true
    },
    revokedAt: Date
}, {
    timestamps: true
});

// Index for faster lookups
apiKeySchema.index({ keyHash: 1 });
apiKeySchema.index({ createdBy: 1 });
apiKeySchema.index({ expiresAt: 1 });
apiKeySchema.index({ isActive: 1 });

const ApiKey = mongoose.model('ApiKey', apiKeySchema);

export default ApiKey;