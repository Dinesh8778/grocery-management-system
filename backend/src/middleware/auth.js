// [MIDDLEWARE] JWT authentication - verifies Bearer token
const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');
const { error } = require('../utils/response');

const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return error(res, 'Access denied. No token provided.', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, jwtConfig.secret);
    // Attach user info to request: { id, role, name }
    req.user = { id: decoded.id, role: decoded.role, name: decoded.name };
    next();
  } catch (err) {
    console.error('[AUTH] Token verification failed:', err.message);
    return error(res, 'Invalid or expired token.', 401);
  }
};

module.exports = auth;
