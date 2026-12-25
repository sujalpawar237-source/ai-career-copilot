import Resume from '../models/Resume.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import { extractPdfText } from '../services/pdfService.js';
import { analyzeResume, improveResume } from '../services/aiService.js';
import { deleteUpload } from '../utils/files.js';
import { cleanString, isValidObjectId, optionalString } from '../utils/validate.js';
import JobDescription from '../models/JobDescription.js';
import InterviewSession from '../models/InterviewSession.js';

export const uploadResume = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'PDF file is required' });

  let extractedText = '';
  let extractionStatus = 'completed';
  let extractionError = '';

  try {
    extractedText = await extractPdfText(req.file.path);
  } catch (error) {
    extractionStatus = 'failed';
    extractionError = error.message;
    await deleteUpload(req.file.path).catch(() => {});
    return res.status(error.status || 422).json({ message: error.message || 'PDF extraction failed' });
  }

  const resume = await Resume.create({
    user: req.user._id,
    title: optionalString(req.body.title, 160) || cleanString(req.file.originalname, 160),
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    filePath: req.file.path,
    extractedText,
    wordCount: extractedText.split(/\s+/).filter(Boolean).length,
    textPreview: extractedText.slice(0, 500),
    extractionStatus,
    extractionError
  });

  res.status(201).json({ resume: serializeResume(resume) });
};

const serializeResume = (resume) => ({
  id: resume._id,
  title: resume.title,
  originalName: resume.originalName,
  mimeType: resume.mimeType,
  size: resume.size,
  wordCount: resume.wordCount,
  textPreview: resume.textPreview,
  extractionStatus: resume.extractionStatus,
  extractionError: resume.extractionError,
  createdAt: resume.createdAt,
  updatedAt: resume.updatedAt
});

export const listResumes = async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ resumes: resumes.map(serializeResume) });
};

const getOwnedResume = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid resume ID' });
    return null;
  }
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id }).select('+extractedText');
  if (!resume) {
    res.status(404).json({ message: 'Resume not found' });
    return null;
  }
  return resume;
};

export const getResume = async (req, res) => {
  const resume = await getOwnedResume(req, res);
  if (!resume) return;
  res.json({ resume: { ...serializeResume(resume), extractedText: resume.extractedText } });
};

export const deleteResume = async (req, res) => {
  const resume = await getOwnedResume(req, res);
  if (!resume) return;
  await ResumeAnalysis.deleteMany({ resume: resume._id });
  await InterviewSession.deleteMany({ resume: resume._id });
  await deleteUpload(resume.filePath).catch(() => {});
  await resume.deleteOne();
  res.json({ message: 'Resume deleted' });
};

export const analyzeResumeById = async (req, res) => {
  const resume = await getOwnedResume(req, res);
  if (!resume) return;
  if (!resume.extractedText) return res.status(422).json({ message: 'Resume text is unavailable' });

  const analysis = await analyzeResume(resume.extractedText, profilePayload(req.user));
  const saved = await ResumeAnalysis.create({
    user: req.user._id,
    resume: resume._id,
    analysisType: 'resume_analysis',
    compatibilityScore: analysis.compatibilityScore,
    summary: analysis.summary,
    strengths: analysis.strengths,
    weaknesses: analysis.weaknesses,
    missingSkills: analysis.missingSkills,
    matchedSkills: analysis.matchedSkills,
    recommendations: analysis.recommendations,
    payload: analysis
  });

  res.status(201).json({ analysis: saved });
};

export const improveResumeById = async (req, res) => {
  const resume = await getOwnedResume(req, res);
  if (!resume) return;
  if (!resume.extractedText) return res.status(422).json({ message: 'Resume text is unavailable' });

  let job = null;
  if (req.body.jobId) {
    if (!isValidObjectId(req.body.jobId)) return res.status(400).json({ message: 'Invalid job ID' });
    job = await JobDescription.findOne({ _id: req.body.jobId, user: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job description not found' });
  }

  const result = await improveResume({
    resumeText: resume.extractedText,
    targetRole: req.body.targetRole || req.user.targetRole,
    jobDescription: job?.description,
    section: req.body.section || 'all',
    profile: profilePayload(req.user)
  });

  await ResumeAnalysis.create({
    user: req.user._id,
    resume: resume._id,
    job: job?._id || null,
    analysisType: 'resume_improvement',
    summary: result.summary || 'AI resume improvement generated',
    recommendations: result.notes || [],
    payload: result
  });

  res.json({ result });
};

export const profilePayload = (user) => ({
  name: user.name,
  targetRole: user.targetRole,
  experienceLevel: user.experienceLevel,
  preferredLocations: user.preferredLocations,
  skills: user.skills,
  bio: user.bio
});
