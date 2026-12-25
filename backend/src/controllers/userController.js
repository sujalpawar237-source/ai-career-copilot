import User from '../models/User.js';
import { toSafeUser } from './authController.js';
import { cleanString, optionalString, stringArray } from '../utils/validate.js';

export const updateProfile = async (req, res) => {
  const { name, targetRole, experienceLevel, preferredLocations, skills, bio } = req.body;
  const update = {};

  if (name !== undefined) update.name = cleanString(name, 100);
  if (targetRole !== undefined) update.targetRole = cleanString(targetRole, 120);
  if (bio !== undefined) update.bio = cleanString(bio, 1000);
  if (experienceLevel !== undefined) {
    const allowed = ['fresher', 'junior', 'mid', 'senior', 'unspecified'];
    if (!allowed.includes(experienceLevel)) return res.status(400).json({ message: 'Invalid experience level' });
    update.experienceLevel = experienceLevel;
  }
  if (preferredLocations !== undefined) update.preferredLocations = stringArray(preferredLocations, 20);
  if (skills !== undefined) update.skills = stringArray(skills, 100, 80);

  if (update.name === '') return res.status(400).json({ message: 'Name cannot be empty' });

  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true });
  res.json({ user: toSafeUser(user) });
};

export const changePassword = async (req, res) => {
  return res.status(501).json({ message: 'Password change is not enabled in this version' });
};
