import crypto from 'crypto';
import ChatHistory from '../models/ChatHistory.js';
import { careerChat } from '../services/aiService.js';
import { cleanString, optionalString } from '../utils/validate.js';
import { profilePayload } from './resumeController.js';

const getHistory = async (userId, sessionId, limit = 30) =>
  ChatHistory.find({ user: userId, sessionId }).sort({ createdAt: -1 }).limit(limit).lean();

export const sendMessage = async (req, res) => {
  const message = cleanString(req.body.message, 4000);
  if (!message) return res.status(400).json({ message: 'Message is required' });

  const sessionId = optionalString(req.body.sessionId, 100) || crypto.randomUUID();
  const history = await getHistory(req.user._id, sessionId);
  const chronological = history.reverse();

  await ChatHistory.create({ user: req.user._id, sessionId, role: 'user', content: message });

  const reply = await careerChat({
    message,
    history: chronological,
    profile: profilePayload(req.user)
  });

  await ChatHistory.create({ user: req.user._id, sessionId, role: 'assistant', content: reply });
  res.json({ sessionId, reply });
};

export const getChatHistory = async (req, res) => {
  const sessionId = optionalString(req.query.sessionId, 100);
  if (!sessionId) return res.status(400).json({ message: 'sessionId is required' });
  const history = await getHistory(req.user._id, sessionId, 100);
  res.json({ sessionId, messages: history.reverse() });
};

export const clearChat = async (req, res) => {
  const sessionId = optionalString(req.body.sessionId || req.query.sessionId, 100);
  if (!sessionId) return res.status(400).json({ message: 'sessionId is required' });
  await ChatHistory.deleteMany({ user: req.user._id, sessionId });
  res.json({ message: 'Chat history cleared' });
};
