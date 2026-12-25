import jwt from 'jsonwebtoken';

export const signToken = (userId) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined');
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
