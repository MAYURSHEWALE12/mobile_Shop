import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import config from '../config/index.js';
import AuditLog from '../models/AuditLog.js';

const generateToken = (user) => ({
  token: jwt.sign(
    { id: user._id, email: user.email, role: user.role, clientId: user.clientId },
    config.jwtSecret,
    { expiresIn: config.jwtExpiry }
  ),
  refreshToken: jwt.sign(
    { id: user._id },
    config.jwtSecret + '_refresh',
    { expiresIn: config.refreshExpiry }
  ),
});

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    user.lastLogin = new Date();
    await user.save();
    const tokens = generateToken(user);
    await AuditLog.create({ userId: user._id, action: 'LOGIN', resource: 'User', details: { email } });
    res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role }, ...tokens });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    const decoded = jwt.verify(refreshToken, config.jwtSecret + '_refresh');
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'User not found' });
    const tokens = generateToken(user);
    res.json(tokens);
  } catch {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};

export const logout = async (req, res) => {
  try {
    await AuditLog.create({ userId: req.user.id, action: 'LOGOUT', resource: 'User' });
    res.json({ message: 'Logged out' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
