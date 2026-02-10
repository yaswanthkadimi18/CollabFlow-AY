import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Client name is required'],
        trim: true,
        maxlength: [200, 'Client name cannot exceed 200 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required']
    },
    company: {
        type: String,
        required: [true, 'Company name is required'],
        trim: true
    },
    industry: {
        type: String,
        trim: true
    },
    address: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String
    },
    website: {
        type: String
    },
    contactPerson: {
        name: String,
        position: String,
        email: String,
        phone: String
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'lead', 'archived'],
        default: 'active'
    },
    notes: {
        type: String,
        maxlength: [1000, 'Notes cannot exceed 1000 characters']
    },
    avatar: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

const Client = mongoose.model('Client', clientSchema);

export default Client; // ✅ Changed from module.exports = Client;