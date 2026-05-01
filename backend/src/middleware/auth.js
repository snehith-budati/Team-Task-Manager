const jwt = require('jsonwebtoken');
const { User } = require('../models');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or deactivated' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

const requireProjectRole = (allowedRoles) => async (req, res, next) => {
  try {
    const { ProjectMember } = require('../models');
    const projectId = req.params.projectId || req.params.id;

    // Global admins bypass project-level checks
    if (req.user.role === 'admin') return next();

    const membership = await ProjectMember.findOne({
      where: { userId: req.user.id, projectId },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: 'Not a member of this project' });
    }

    if (!allowedRoles.includes(membership.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient project permissions' });
    }

    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate, requireAdmin, requireProjectRole };
