import mongoose from 'mongoose';

const appSettingSchema = new mongoose.Schema({
    companyName: {
        type: String,
        default: 'CollabAY Flow'
    },
    companyLogo: String,
    companyAddress: String,
    companyPhone: String,
    companyEmail: String,
    timezone: {
        type: String,
        default: 'UTC'
    },
    dateFormat: {
        type: String,
        enum: ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'],
        default: 'MM/DD/YYYY'
    },
    timeFormat: {
        type: String,
        enum: ['12h', '24h'],
        default: '12h'
    },
    language: {
        type: String,
        default: 'en'
    },
    allowRegistrations: {
        type: Boolean,
        default: true
    },
    requireEmailVerification: {
        type: Boolean,
        default: false
    },
    maxFileSize: {
        type: Number,
        default: 10, // MB
        min: 1,
        max: 100
    },
    allowedFileTypes: [String],
    sessionTimeout: {
        type: Number,
        default: 24, // hours
        min: 1,
        max: 720
    },
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    maintenanceMessage: String,
    smtp: {
        host: String,
        port: Number,
        secure: Boolean,
        auth: {
            user: String,
            pass: String
        }
    },
    socialLinks: {
        facebook: String,
        twitter: String,
        linkedin: String,
        github: String
    },
    themeSettings: {
        primaryColor: {
            type: String,
            default: '#3b82f6'
        },
        secondaryColor: {
            type: String,
            default: '#10b981'
        },
        darkMode: {
            type: Boolean,
            default: false
        }
    }
}, {
    timestamps: true
});

const AppSetting = mongoose.model('AppSetting', appSettingSchema);

export default AppSetting;