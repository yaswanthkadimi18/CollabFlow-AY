import mongoose from 'mongoose';

const integrationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['google_calendar', 'outlook_calendar', 'slack', 'github', 'jira', 'trello'],
        required: true
    },
    credentials: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    settings: {
        syncFrequency: {
            type: String,
            enum: ['realtime', 'hourly', 'daily', 'weekly'],
            default: 'daily'
        },
        autoSync: {
            type: Boolean,
            default: true
        },
        syncDirection: {
            type: String,
            enum: ['both', 'inbound', 'outbound'],
            default: 'both'
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastSynced: Date,
    syncStatus: {
        type: String,
        enum: ['pending', 'in_progress', 'completed', 'failed'],
        default: 'pending'
    },
    error: String
}, {
    timestamps: true
});

// Index for faster lookups
integrationSchema.index({ user: 1, type: 1 }, { unique: true });

const Integration = mongoose.model('Integration', integrationSchema);

export default Integration;