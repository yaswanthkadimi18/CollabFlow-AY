import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    action: {
        type: String,
        required: true,
        enum: [
            'login', 'logout', 'create_user', 'update_user', 'delete_user',
            'create_project', 'update_project', 'delete_project',
            'create_task', 'update_task', 'delete_task',
            'create_team', 'update_team', 'delete_team',
            'create_event', 'update_event', 'delete_event',
            'update_profile', 'change_password',
            'create_backup', 'restore_backup',
            'create_api_key', 'revoke_api_key',
            'connect_integration', 'disconnect_integration',
            'update_app_settings', 'system_event'
        ]
    },
    details: String,
    metadata: mongoose.Schema.Types.Mixed,
    ipAddress: String,
    userAgent: String
}, {
    timestamps: true
});

// Index for faster queries
auditLogSchema.index({ user: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;