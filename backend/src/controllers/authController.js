import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../config/jwt.js';
import { cleanString, requireString } from '../utils/validate.js';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  targetRole: user.targetRole,
  experienceLevel: user.experienceLevel,
  preferredLocations: user.preferredLocations,
  skills: user.skills,
  bio: user.bio,
  createdAt: user.createdAt
});

const validateCredentials = ({ name, email, password }) => {
  const cleanName = requireString(name, 'Name', 100);
  const cleanEmail = requireString(email, 'Email', 254).toLowerCase();
  if (!emailRegex.test(cleanEmail)) throw Object.assign(new Error('Invalid email address'), { status: 400 });
  if (!password || password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters'), { status: 400 });
  return { name: cleanName, email: cleanEmail, password };
};

export const register = async (req, res) => {
  const { name, email, password } = validateCredentials(req.body);
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ message: 'An account with this email already exists' });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  const token = signToken(user._id);
  res.status(201).json({ token, user: toSafeUser(user) });
};

export const login = async (req, res) => {
  const email = cleanString(req.body.email, 254).toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = signToken(user._id);
  res.json({ token, user: toSafeUser(user) });
};

export const me = async (req, res) => {
  res.json({ user: toSafeUser(req.user) });
};

export { toSafeUser };
