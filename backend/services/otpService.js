const OTP = require('../models/OTP');
const { generateOTP } = require('../utils/helpers');
const { sendOTPEmail } = require('../utils/emailService');

class OTPService {
  /**
   * Generate and send OTP
   */
  static async sendOTP(email, phone, userId, purpose) {
    // Invalidate previous OTPs
    await OTP.deleteMany({
      $or: [{ email }, { phone }],
      purpose,
    });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRE_MINUTES) || 3) * 60 * 1000);

    await OTP.create({
      userId,
      email,
      phone,
      otp,
      purpose,
      expiresAt,
    });

    // Send OTP via email
    if (email) {
      await sendOTPEmail(email, otp);
    }

    // In development, log OTP
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEV] OTP for ${email || phone}: ${otp}`);
    }

    return true;
  }

  /**
   * Verify OTP
   */
  static async verifyOTP(emailOrPhone, otpCode, purpose) {
    const query = {
      purpose,
      isUsed: false,
    };

    if (emailOrPhone.includes('@')) {
      query.email = emailOrPhone;
    } else {
      query.phone = emailOrPhone;
    }

    const otpRecord = await OTP.findOne(query).sort({ createdAt: -1 });

    if (!otpRecord) {
      throw new Error('No OTP found. Please request a new one.');
    }

    if (otpRecord.expiresAt < new Date()) {
      throw new Error('OTP has expired. Please request a new one.');
    }

    if (otpRecord.attempts >= 5) {
      throw new Error('Maximum OTP attempts exceeded. Please request a new one.');
    }

    if (otpRecord.otp !== otpCode) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      throw new Error('Invalid OTP. Please try again.');
    }

    // Mark as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    return otpRecord;
  }
}

module.exports = OTPService;
