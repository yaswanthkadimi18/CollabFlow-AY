import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema({
    minutesBefore: {
        type: Number,
        required: true
    },
    method: {
        type: String,
        enum: ['email', 'push', 'both'],
        default: 'push'
    },
    sent: {
        type: Boolean,
        default: false
    }
});

const recurringRuleSchema = new mongoose.Schema({
    frequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'yearly'],
        required: true
    },
    interval: {
        type: Number,
        default: 1,
        min: 1
    },
    count: {
        type: Number,
        min: 1
    },
    until: Date,
    byDay: [String], // For weekly: ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
    byMonthDay: [Number], // For monthly: [1, 15, 31]
    byYearDay: [Number], // For yearly: [1, 365]
    exceptions: [Date] // Dates to exclude
});

const calendarEventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Event title is required'],
        trim: true
    },
    description: String,
    start: {
        type: Date,
        required: [true, 'Start date is required']
    },
    end: {
        type: Date,
        required: [true, 'End date is required']
    },
    allDay: {
        type: Boolean,
        default: false
    },
    type: {
        type: String,
        enum: ['meeting', 'deadline', 'milestone', 'task', 'reminder', 'holiday', 'personal'],
        default: 'meeting'
    },
    color: {
        type: String,
        default: '#3b82f6'
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project'
    },
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    location: String,
    reminders: [reminderSchema],
    recurring: recurringRuleSchema,
    parentEvent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CalendarEvent'
    },
    status: {
        type: String,
        enum: ['scheduled', 'in-progress', 'completed', 'cancelled'],
        default: 'scheduled'
    },
    isPublic: {
        type: Boolean,
        default: false
    },
    externalCalendarId: String,
    externalCalendarType: {
        type: String,
        enum: ['google', 'outlook', 'apple', null],
        default: null
    }
}, {
    timestamps: true
});

// Indexes for better performance
calendarEventSchema.index({ start: 1, end: 1 });
calendarEventSchema.index({ createdBy: 1 });
calendarEventSchema.index({ participants: 1 });
calendarEventSchema.index({ project: 1 });
calendarEventSchema.index({ team: 1 });
calendarEventSchema.index({ type: 1 });
calendarEventSchema.index({ status: 1 });
calendarEventSchema.index({ recurring: 1 });

// Virtual for event duration in minutes
calendarEventSchema.virtual('durationMinutes').get(function () {
    return (this.end - this.start) / (1000 * 60);
});

// Virtual for isPast
calendarEventSchema.virtual('isPast').get(function () {
    return this.end < new Date();
});

// Virtual for isOngoing
calendarEventSchema.virtual('isOngoing').get(function () {
    const now = new Date();
    return this.start <= now && this.end >= now;
});

const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);

export default CalendarEvent;