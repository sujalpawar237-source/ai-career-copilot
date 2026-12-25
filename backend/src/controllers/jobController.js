import JobDescription from '../models/JobDescription.js';
import Resume from '../models/Resume.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import InterviewSession from '../models/InterviewSession.js';
import { matchResumeWithJob, analyzeSkillGap, generateEmbedding, cosineSimilarity } from '../services/aiService.js';
import { cleanString, isValidObjectId, requireString, stringArray } from '../utils/validate.js';
import { profilePayload } from './resumeController.js';

const serializeJob = (job) => ({
  id: job._id,
  title: job.title,
  company: job.company,
  location: job.location,
  description: job.description,
  extractedSkills: job.extractedSkills,
  createdAt: job.createdAt,
  updatedAt: job.updatedAt
});

const extractSimpleSkills = (text = '') => {
  const known = ['javascript', 'typescript', 'python', 'java', 'c++', 'react', 'node.js', 'nodejs', 'express', 'mongodb', 'sql', 'aws', 'docker', 'kubernetes', 'git', 'html', 'css', 'tailwind', 'next.js', 'redux', 'graphql', 'rest api', 'machine learning', 'deep learning', 'nlp', 'pandas', 'numpy', 'tensorflow', 'pytorch', 'figma', 'agile', 'scrum'];
  const lower = text.toLowerCase();
  return known.filter((skill) => lower.includes(skill));
};

export const createJob = async (req, res) => {
  const title = requireString(req.body.title, 'Job title', 160);
  const description = requireString(req.body.description, 'Job description', 50000);
  const normalizedText = `${title} ${description}`.toLowerCase().replace(/\s+/g, ' ').trim();
  const extractedSkills = stringArray(req.body.extractedSkills, 100, 80);

  const job = await JobDescription.create({
    user: req.user._id,
    title,
    company: cleanString(req.body.company, 160),
    location: cleanString(req.body.location, 160),
    description,
    normalizedText,
    extractedSkills: extractedSkills.length ? extractedSkills : extractSimpleSkills(description)
  });

  res.status(201).json({ job: serializeJob(job) });
};

export const listJobs = async (req, res) => {
  const jobs = await JobDescription.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ jobs: jobs.map(serializeJob) });
};

const getOwnedJob = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid job ID' });
    return null;
  }
  const job = await JobDescription.findOne({ _id: req.params.id, user: req.user._id });
  if (!job) {
    res.status(404).json({ message: 'Job description not found' });
    return null;
  }
  return job;
};

export const getJob = async (req, res) => {
  const job = await getOwnedJob(req, res);
  if (job) res.json({ job: serializeJob(job) });
};

export const updateJob = async (req, res) => {
  const job = await getOwnedJob(req, res);
  if (!job) return;

  const update = {};
  if (req.body.title !== undefined) update.title = requireString(req.body.title, 'Job title', 160);
  if (req.body.description !== undefined) update.description = requireString(req.body.description, 'Job description', 50000);
  if (req.body.company !== undefined) update.company = cleanString(req.body.company, 160);
  if (req.body.location !== undefined) update.location = cleanString(req.body.location, 160);
  if (update.title || update.description) {
    const merged = { ...job.toObject(), ...update };
    update.normalizedText = `${merged.title} ${merged.description}`.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  const updated = await JobDescription.findByIdAndUpdate(job._id, update, { new: true, runValidators: true });
  res.json({ job: serializeJob(updated) });
};

export const deleteJob = async (req, res) => {
  const job = await getOwnedJob(req, res);
  if (!job) return;
  await ResumeAnalysis.deleteMany({ job: job._id });
  await InterviewSession.deleteMany({ job: job._id });
  await job.deleteOne();
  res.json({ message: 'Job description deleted' });
};

const getResumeForMatching = async (req) => {
  let resume;
  if (req.body.resumeId) {
    if (!isValidObjectId(req.body.resumeId)) return { error: 'Invalid resume ID' };
    resume = await Resume.findOne({ _id: req.body.resumeId, user: req.user._id }).select('+extractedText');
    if (!resume) return { error: 'Resume not found' };
  } else {
    resume = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 }).select('+extractedText');
    if (!resume) return { error: 'Upload a resume before running job matching' };
  }
  if (!resume.extractedText) return { error: 'Resume text is unavailable' };
  return { resume };
};

const ensureEmbedding = async (document, text, save = true) => {
  if (Array.isArray(document.embedding) && document.embedding.length) return document.embedding;
  document.embedding = await generateEmbedding(text);
  if (save) await document.save();
  return document.embedding;
};

const semanticMatchScore = async (resume, job) => {
  if (process.env.USE_SEMANTIC_MATCHING !== 'true') return null;

  try {
    const [resumeEmbedding, jobEmbedding] = await Promise.all([
      ensureEmbedding(resume, `${resume.title}\n${resume.extractedText}`),
      ensureEmbedding(job, `${job.title}\n${job.company}\n${job.location}\n${job.description}`)
    ]);
    return Math.round(cosineSimilarity(resumeEmbedding, jobEmbedding) * 100);
  } catch (error) {
    return { error: error.message };
  }
};

export const matchJob = async (req, res) => {
  const job = await getOwnedJob(req, res);
  if (!job) return;

  const { resume, error } = await getResumeForMatching(req);
  if (error) return res.status(error === 'Invalid resume ID' ? 400 : 404).json({ message: error });

  const result = await matchResumeWithJob(resume.extractedText, job, profilePayload(req.user));
  result.semanticScore = await semanticMatchScore(resume, job);
  const saved = await ResumeAnalysis.create({
    user: req.user._id,
    resume: resume._id,
    job: job._id,
    analysisType: 'job_match',
    compatibilityScore: result.compatibilityScore,
    summary: result.summary,
    strengths: result.strengths,
    weaknesses: result.weaknesses,
    missingSkills: result.missingSkills,
    matchedSkills: result.matchedSkills,
    recommendations: result.recommendations,
    payload: result
  });

  res.status(201).json({ analysis: saved });
};

export const skillGap = async (req, res) => {
  const job = await getOwnedJob(req, res);
  if (!job) return;

  const { resume, error } = await getResumeForMatching(req);
  if (error) return res.status(error === 'Invalid resume ID' ? 400 : 404).json({ message: error });

  const result = await analyzeSkillGap(resume.extractedText, job, profilePayload(req.user));
  const saved = await ResumeAnalysis.create({
    user: req.user._id,
    resume: resume._id,
    job: job._id,
    analysisType: 'skill_gap',
    compatibilityScore: result.compatibilityScore,
    summary: result.summary,
    strengths: result.matchedSkills,
    weaknesses: result.missingSkills,
    missingSkills: result.missingSkills,
    matchedSkills: result.matchedSkills,
    recommendations: result.roadmap,
    payload: result
  });

  res.status(201).json({ analysis: saved });
};
