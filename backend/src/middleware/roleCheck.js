// [MIDDLEWARE] Role-based access control guard
const { error } = require('../utils/response');

/**
 * Factory function that returns middleware enforcing a required role.
 * Usage: router.post('/route', auth, requireRole('admin'), controller)
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, 'Authentication required.', 401);
    }

    if (!roles.includes(req.user.role)) {
      return error(
        res,
        `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
        403
      );
    }

    next();
  };
};

module.exports = { requireRole };
