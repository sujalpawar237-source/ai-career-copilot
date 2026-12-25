import ResumeAnalysis from '../models/ResumeAnalysis.js';
import { isValidObjectId } from '../utils/validate.js';

export const listAnalyses = async (req, res) => {
  const { type, resumeId, jobId, limit = 50 } = req.query;
  const filter = { user: req.user._id };
  if (type) filter.analysisType = String(type);
  if (resumeId && isValidObjectId(resumeId)) filter.resume = resumeId;
  if (jobId && isValidObjectId(jobId)) filter.job = jobId;

  const analyses = await ResumeAnalysis.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 50, 100))
    .populate('resume', 'title originalName')
    .populate('job', 'title company');

  res.json({ analyses });
};

export const getAnalysis = async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid analysis ID' });
  const analysis = await ResumeAnalysis.findOne({ _id: req.params.id, user: req.user._id })
    .populate('resume', 'title originalName')
    .populate('job', 'title company');
  if (!analysis) return res.status(404).json({ message: 'Analysis not found' });
  res.json({ analysis });
};
