const User = require('../models/User');
const { generateToken } = require('../utils/helpers');
const OTPService = require('./otpService');

class AuthService {
  /**
   * Register a new user
   */
  static async register(userData) {
    // Check existing user
    const existingUser = await User.findOne({
      $or: [{ email: userData.email }, { phone: userData.phone }],
    });

    if (existingUser) {
      if (existingUser.email === userData.email) {
        throw new Error('Email already registered');
      }
      throw new Error('Phone number already registered');
    }

    // Create user
    const user = await User.create(userData);

    // Send verification OTP
    await OTPService.sendOTP(user.email, user.phone, user._id, 'registration');

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verificationStatus: user.verificationStatus,
      },
      message: 'Registration successful. OTP sent to your email.',
    };
  }

  /**
   * Login - Step 1: Verify password
   */
  static async login(emailOrPhone, password) {
    const query = emailOrPhone.includes('@')
      ? { email: emailOrPhone }
      : { phone: emailOrPhone };

    const user = await User.findOne(query).select('+password');

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    if (user.accountStatus === 'banned') {
      throw new Error('Your account has been banned');
    }

    // Send OTP for 2FA
    await OTPService.sendOTP(user.email, user.phone, user._id, 'login');

    return {
      message: 'Password verified. OTP sent for verification.',
      userId: user._id,
      email: user.email,
    };
  }

  /**
   * Login - Step 2: Verify OTP and issue token
   */
  static async verifyLoginOTP(emailOrPhone, otpCode) {
    const otpRecord = await OTPService.verifyOTP(emailOrPhone, otpCode, 'login');

    const query = emailOrPhone.includes('@')
      ? { email: emailOrPhone }
      : { phone: emailOrPhone };

    const user = await User.findOne(query);
    if (!user) {
      throw new Error('User not found');
    }

    // Mark email/phone as verified
    if (emailOrPhone.includes('@')) {
      user.emailVerified = true;
    } else {
      user.phoneVerified = true;
    }
    await user.save();

    const token = generateToken(user._id);

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        bloodGroup: user.bloodGroup,
        verificationStatus: user.verificationStatus,
        accountStatus: user.accountStatus,
        isAvailable: user.isAvailable,
        avatar: user.avatar,
        location: user.location,
      },
    };
  }

  /**
   * Forgot password - send OTP
   */
  static async forgotPassword(email) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('No account found with this email');
    }

    await OTPService.sendOTP(email, user.phone, user._id, 'forgot_password');

    return { message: 'OTP sent to your email for password reset.' };
  }

  /**
   * Reset password
   */
  static async resetPassword(email, otpCode, newPassword) {
    await OTPService.verifyOTP(email, otpCode, 'forgot_password');

    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('User not found');
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password reset successfully.' };
  }
}

module.exports = AuthService;
