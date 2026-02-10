import mongoose from 'mongoose';

const teamMemberSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    role: {
        type: String,
        enum: ['manager', 'lead', 'member', 'viewer'],
        default: 'member'
    },
    joinedAt: {
        type: Date,
        default: Date.now
    },
    skills: [{
        type: String,
        trim: true
    }],
    permissions: {
        canEditProjects: { type: Boolean, default: false },
        canAssignTasks: { type: Boolean, default: false },
        canManageTeam: { type: Boolean, default: false }
    }
});

const teamSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Team name is required'],
        trim: true,
        unique: true
    },
    description: {
        type: String,
        required: [true, 'Team description is required']
    },
    department: {
        type: String,
        required: [true, 'Department is required'],
        trim: true
    },
    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    members: [teamMemberSchema],
    projects: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project'
    }],
    settings: {
        allowMemberInvites: { type: Boolean, default: true },
        defaultTaskView: { type: String, enum: ['list', 'board', 'calendar'], default: 'board' },
        notificationPreferences: {
            email: { type: Boolean, default: true },
            push: { type: Boolean, default: true },
            taskAssignments: { type: Boolean, default: true },
            deadlineReminders: { type: Boolean, default: true }
        }
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Indexes for better performance
teamSchema.index({ name: 1 });
teamSchema.index({ department: 1 });
teamSchema.index({ manager: 1 });
teamSchema.index({ 'members.user': 1 });
teamSchema.index({ createdAt: -1 });

// Middleware to update user's teams array when added/removed
teamSchema.pre('save', async function (next) {
    try {
        // Get the current and previous state
        const team = this;

        if (team.isNew) {
            return next();
        }

        // Handle member changes
        const originalTeam = await Team.findById(team._id);
        if (originalTeam) {
            const originalMembers = new Set(originalTeam.members.map(m => m.user.toString()));
            const newMembers = new Set(team.members.map(m => m.user.toString()));

            // Find added members
            const addedMembers = Array.from(newMembers).filter(x => !originalMembers.has(x));

            // Find removed members
            const removedMembers = Array.from(originalMembers).filter(x => !newMembers.has(x));

            // Update user documents
            if (addedMembers.length > 0) {
                await mongoose.model('User').updateMany(
                    { _id: { $in: addedMembers } },
                    { $addToSet: { teams: team._id } }
                );
            }

            if (removedMembers.length > 0) {
                await mongoose.model('User').updateMany(
                    { _id: { $in: removedMembers } },
                    { $pull: { teams: team._id } }
                );
            }
        }

        next();
    } catch (error) {
        next(error);
    }
});

const Team = mongoose.model('Team', teamSchema);

export default Team;