// Simplified email service - you can integrate with nodemailer later
const sendEmail = async (options) => {
    console.log('📧 Email would be sent:', options);
    // For now, just log the email
    return Promise.resolve();
};

module.exports = sendEmail;