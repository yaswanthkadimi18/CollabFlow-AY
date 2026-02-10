import ApiResponse from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';
import CalendarEvent from '../models/CalenderEvent.model.js';

export const getCalendarEvents = asyncHandler(async (req, res, next) => {
    const { startDate, endDate, type } = req.query;
    const userId = req.user.id;

    let query = { createdBy: userId };

    if (startDate && endDate) {
        query.start = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        };
    }

    if (type) {
        query.type = type;
    }

    const events = await CalendarEvent.find(query)
        .sort('start')
        .populate('createdBy', 'firstName lastName avatar')
        .populate('project', 'name')
        .populate('team', 'name')
        .populate('participants', 'firstName lastName avatar');

    res.status(200).json(
        new ApiResponse(200, { events }, 'Calendar events retrieved successfully')
    );
});

// @desc    Create calendar event
// @route   POST /api/calendar/events
// @access  Private
export const createCalendarEvent = asyncHandler(async (req, res, next) => {
    const { title, description, start, end, type, project, team, participants, color } = req.body;
    const userId = req.user.id;

    const event = await CalendarEvent.create({
        title,
        description,
        start,
        end,
        type,
        project,
        team,
        color,
        participants,
        createdBy: userId
    });

    const populatedEvent = await CalendarEvent.findById(event._id)
        .populate('createdBy', 'firstName lastName avatar')
        .populate('project', 'name')
        .populate('team', 'name')
        .populate('participants', 'firstName lastName avatar');

    res.status(201).json(
        new ApiResponse(201, { event: populatedEvent }, 'Calendar event created successfully')
    );
});

// @desc    Get event by ID
// @route   GET /api/calendar/events/:id
// @access  Private
export const getEventById = asyncHandler(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    const event = await CalendarEvent.findById(id)
        .populate('createdBy', 'firstName lastName avatar')
        .populate('project', 'name')
        .populate('team', 'name')
        .populate('participants', 'firstName lastName avatar');

    if (!event) {
        return res.status(404).json(
            new ApiResponse(404, null, 'Calendar event not found')
        );
    }

    // Check if user has access to this event
    if (event.createdBy.toString() !== userId &&
        !event.participants.some(p => p._id.toString() === userId)) {
        return res.status(403).json(
            new ApiResponse(403, null, 'Not authorized to view this event')
        );
    }

    res.status(200).json(
        new ApiResponse(200, { event }, 'Calendar event retrieved successfully')
    );
});

// @desc    Update calendar event
// @route   PUT /api/calendar/events/:id
// @access  Private
export const updateCalendarEvent = asyncHandler(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    let event = await CalendarEvent.findById(id);

    if (!event) {
        return res.status(404).json(
            new ApiResponse(404, null, 'Calendar event not found')
        );
    }

    // Check if user owns the event
    if (event.createdBy.toString() !== userId) {
        return res.status(403).json(
            new ApiResponse(403, null, 'Not authorized to update this event')
        );
    }

    event = await CalendarEvent.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
    )
        .populate('createdBy', 'firstName lastName avatar')
        .populate('project', 'name')
        .populate('team', 'name')
        .populate('participants', 'firstName lastName avatar');

    res.status(200).json(
        new ApiResponse(200, { event }, 'Calendar event updated successfully')
    );
});

// @desc    Delete calendar event
// @route   DELETE /api/calendar/events/:id
// @access  Private
export const deleteCalendarEvent = asyncHandler(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    const event = await CalendarEvent.findById(id);

    if (!event) {
        return res.status(404).json(
            new ApiResponse(404, null, 'Calendar event not found')
        );
    }

    // Check if user owns the event
    if (event.createdBy.toString() !== userId) {
        return res.status(403).json(
            new ApiResponse(403, null, 'Not authorized to delete this event')
        );
    }

    await event.deleteOne();

    res.status(200).json(
        new ApiResponse(200, null, 'Calendar event deleted successfully')
    );
});

// @desc    Get upcoming events
// @route   GET /api/calendar/upcoming
// @access  Private
export const getUpcomingEvents = asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const { limit = 10 } = req.query;

    const events = await CalendarEvent.find({
        $or: [
            { createdBy: userId },
            { participants: userId }
        ],
        start: { $gte: new Date() }
    })
        .sort('start')
        .limit(parseInt(limit))
        .populate('createdBy', 'firstName lastName avatar')
        .populate('project', 'name')
        .populate('team', 'name');

    res.status(200).json(
        new ApiResponse(200, { events }, 'Upcoming events retrieved successfully')
    );
});

// @desc    Get availability
// @route   GET /api/calendar/availability
// @access  Private
export const getAvailability = asyncHandler(async (req, res, next) => {
    const { date, duration = 60 } = req.query; // duration in minutes
    const userId = req.user.id;

    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Get events for the user on that day
    const events = await CalendarEvent.find({
        $or: [
            { createdBy: userId },
            { participants: userId }
        ],
        $or: [
            { start: { $gte: startOfDay, $lte: endOfDay } },
            { end: { $gte: startOfDay, $lte: endOfDay } },
            {
                $and: [
                    { start: { $lte: startOfDay } },
                    { end: { $gte: endOfDay } }
                ]
            }
        ]
    }).select('start end');

    // Simple availability calculation (you can enhance this)
    const workingHours = {
        start: 9, // 9 AM
        end: 17   // 5 PM
    };

    const durationMs = duration * 60 * 1000;
    const availableSlots = [];

    // Generate slots (simplified logic)
    for (let hour = workingHours.start; hour < workingHours.end; hour++) {
        const slotStart = new Date(targetDate.setHours(hour, 0, 0, 0));
        const slotEnd = new Date(slotStart.getTime() + durationMs);

        // Check if slot conflicts with existing events
        const hasConflict = events.some(event => {
            return (slotStart < event.end && slotEnd > event.start);
        });

        if (!hasConflict) {
            availableSlots.push({
                start: slotStart,
                end: slotEnd
            });
        }
    }

    res.status(200).json(
        new ApiResponse(200, {
            date: targetDate,
            availableSlots,
            totalSlots: availableSlots.length
        }, 'Availability retrieved successfully')
    );
});

// @desc    Sync with external calendar
// @route   POST /api/calendar/sync
// @access  Private
export const syncWithExternalCalendar = asyncHandler(async (req, res, next) => {
    // Placeholder for external calendar sync
    res.status(200).json(
        new ApiResponse(200, null, 'Sync functionality will be implemented soon')
    );
});

// @desc    Create recurring event
// @route   POST /api/calendar/recurring
// @access  Private
export const createRecurringEvent = asyncHandler(async (req, res, next) => {
    // Placeholder for recurring events
    res.status(200).json(
        new ApiResponse(200, null, 'Recurring events will be implemented soon')
    );
});