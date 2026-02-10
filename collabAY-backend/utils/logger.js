const logger = {
    info: (message, data = {}) => {
        console.log(`ℹ️  [${new Date().toISOString()}] ${message}`, data);
    },
    error: (message, error = {}) => {
        console.error(`❌ [${new Date().toISOString()}] ${message}`, error);
    },
    warn: (message, data = {}) => {
        console.warn(`⚠️  [${new Date().toISOString()}] ${message}`, data);
    }
};

module.exports = logger;