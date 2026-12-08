const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Blood Donor Platform" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error('Email sending failed:', error.message);
    return false;
  }
};

const sendOTPEmail = async (email, otp) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #DC2626;">🩸 Blood Donor Platform</h1>
      </div>
      <div style="background: #f9fafb; border-radius: 8px; padding: 24px; text-align: center;">
        <h2 style="margin-bottom: 10px;">Your Verification Code</h2>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #DC2626; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 14px;">
          This code will expire in 3 minutes. Do not share this code with anyone.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: 'Your OTP Verification Code',
    html,
  });
};

const sendVerificationStatusEmail = async (email, name, status) => {
  const statusColor = status === 'approved' ? '#16a34a' : '#DC2626';
  const statusText = status === 'approved'
    ? 'Your account has been verified. You can now use all platform features.'
    : 'Your verification request has been rejected. Please re-upload your documents.';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #DC2626;">🩸 Blood Donor Platform</h1>
      </div>
      <div style="background: #f9fafb; border-radius: 8px; padding: 24px;">
        <h2>Hello ${name},</h2>
        <p style="color: ${statusColor}; font-weight: bold; font-size: 18px;">
          Account ${status.charAt(0).toUpperCase() + status.slice(1)}
        </p>
        <p>${statusText}</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `Account Verification ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    html,
  });
};

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendVerificationStatusEmail,
};
