// [CONTROLLER] Auth - login and current user
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { jwt: jwtConfig } = require('../config/env');
const { success, error } = require('../utils/response');

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    // 2. Find user by email (case-insensitive)
    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });

    if (!user) {
      console.log('[AUTH] Login failed - user not found:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // 3. Check is_active
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is disabled. Contact admin.'
      });
    }

    // 4. Compare password with bcrypt
    const isMatch = await bcrypt.compare(password, user.password_hash);
    console.log('[AUTH] Password match result:', isMatch, 'for:', email);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // 5. Sign JWT
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET || jwtConfig.secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    // 6. Return token + user info
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });

  } catch (err) {
    console.error('[AUTH] Login error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during login.'
    });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'role', 'is_active', 'created_at'],
    });

    if (!user) {
      return error(res, 'User not found.', 404);
    }

    return success(res, user, 'Current user retrieved');
  } catch (err) {
    console.error('[AUTH] GetMe error:', err.message);
    return error(res, 'Server error.', 500);
  }
};

module.exports = { login, getMe };
