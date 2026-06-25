import jwt from 'jsonwebtoken';
import config from '../config/index.js';

export const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  const normalizedUserRole = req.user?.role?.replace('_', '') || '';
  const normalizedRoles = roles.map(r => r.replace('_', ''));
  if (!normalizedRoles.includes(normalizedUserRole)) {
    return res.status(403).json({ message: 'Insufficient permissions' });
  }
  next();
};

export const requireRole = (...roles) => authorize(...roles);

export const superAdminAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const normalizedRole = decoded.role?.replace('_', '') || '';
    if (normalizedRole !== 'superadmin') {
      return res.status(403).json({ message: 'Super admin access required' });
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

export const clientAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const normalizedRole = decoded.role?.replace('_', '') || '';
    if (normalizedRole !== 'clientadmin' && normalizedRole !== 'staff') {
      return res.status(403).json({ message: 'Client user access required' });
    }
    if (!decoded.clientId) {
      return res.status(403).json({ message: 'No client context in token' });
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

export const clientAccess = (req, res, next) => {
  if (req.user?.role?.replace('_', '') === 'superadmin') return next();
  req.body.clientId = req.user?.clientId;
  next();
};

