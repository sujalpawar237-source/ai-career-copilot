import InterviewSession from '../models/InterviewSession.js';
import Resume from '../models/Resume.js';
import JobDescription from '../models/JobDescription.js';
import { generateInterviewQuestions, evaluateInterviewAnswer } from '../services/aiService.js';
import { cleanString, isValidObjectId, requireString } from '../utils/validate.js';
import { profilePayload } from './resumeController.js';

const serializeSession = (session) => ({
  id: session._id,
  title: session.title,
  type: session.type,
  status: session.status,
  overallScore: session.overallScore,
  overallFeedback: session.overallFeedback,
  questions: session.questions,
  resume: session.resume,
  job: session.job,
  createdAt: session.createdAt,
  updatedAt: session.updatedAt
});

const getResume = async (req, resumeId) => {
  if (resumeId) {
    if (!isValidObjectId(resumeId)) return { error: 'Invalid resume ID', status: 400 };
    const resume = await Resume.findOne({ _id: resumeId, user: req.user._id }).select('+extractedText');
    if (!resume) return { error: 'Resume not found', status: 404 };
    return { resume };
  }
  const resume = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 }).select('+extractedText');
  if (!resume) return { error: 'Upload a resume before generating interview questions', status: 404 };
  return { resume };
};

const getJob = async (req, jobId) => {
  if (!jobId) return { job: null };
  if (!isValidObjectId(jobId)) return { error: 'Invalid job ID', status: 400 };
  const job = await JobDescription.findOne({ _id: jobId, user: req.user._id });
  if (!job) return { error: 'Job description not found', status: 404 };
  return { job };
};

export const generateSession = async (req, res) => {
  const { resume, error, status = 404 } = await getResume(req, req.body.resumeId);
  if (error) return res.status(status).json({ message: error });

  const jobResult = await getJob(req, req.body.jobId);
  if (jobResult.error) return res.status(jobResult.status).json({ message: jobResult.error });

  const type = ['technical', 'hr', 'mixed'].includes(req.body.type) ? req.body.type : 'mixed';
  const questions = await generateInterviewQuestions({
    resumeText: resume.extractedText,
    job: jobResult.job,
    type,
    count: req.body.count || 8,
    profile: profilePayload(req.user)
  });

  const session = await InterviewSession.create({
    user: req.user._id,
    resume: resume._id,
    job: jobResult.job?._id || null,
    title: cleanString(req.body.title, 160) || `${type === 'mixed' ? 'Mixed' : type[0].toUpperCase() + type.slice(1)} interview prep`,
    type,
    status: 'draft',
    questions
  });

  res.status(201).json({ session: serializeSession(session) });
};

export const listSessions = async (req, res) => {
  const sessions = await InterviewSession.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ sessions: sessions.map(serializeSession) });
};

const getOwnedSession = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid interview session ID' });
    return null;
  }
  const session = await InterviewSession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) {
    res.status(404).json({ message: 'Interview session not found' });
    return null;
  }
  return session;
};

export const getSession = async (req, res) => {
  const session = await getOwnedSession(req, res);
  if (session) res.json({ session: serializeSession(session) });
};

export const saveAnswer = async (req, res) => {
  const session = await getOwnedSession(req, res);
  if (!session) return;

  const answer = requireString(req.body.answer, 'Answer', 10000);
  const question = session.questions.find((item) => item.id === req.params.questionId);
  if (!question) return res.status(404).json({ message: 'Question not found' });

  question.answer = answer;
  question.evaluation = null;
  if (session.status === 'draft') session.status = 'in_progress';
  session.markModified('questions');
  await session.save();

  res.json({ session: serializeSession(session) });
};

export const evaluateSession = async (req, res) => {
  const session = await getOwnedSession(req, res);
  if (!session) return;

  const answered = session.questions.filter((question) => question.answer && question.answer.trim());
  if (!answered.length) return res.status(400).json({ message: 'Answer at least one question before evaluation' });

  let resumeText = '';
  let job = null;
  if (session.resume) {
    const resume = await Resume.findById(session.resume).select('+extractedText');
    resumeText = resume?.extractedText || '';
  }
  if (session.job) job = await JobDescription.findById(session.job);

  for (const question of answered) {
    if (!question.evaluation) {
      question.evaluation = await evaluateInterviewAnswer({
        question,
        answer: question.answer,
        resumeText,
        job,
        profile: profilePayload(req.user)
      });
    }
  }

  const scores = answered.map((question) => question.evaluation?.score).filter((score) => Number.isFinite(score));
  session.overallScore = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : undefined;
  session.overallFeedback = answered.every((question) => question.evaluation)
    ? 'Evaluation complete. Review each answer for question-specific feedback and improvement points.'
    : '';
  session.status = 'completed';
  session.markModified('questions');
  await session.save();

  res.json({ session: serializeSession(session) });
};

export const deleteSession = async (req, res) => {
  const session = await getOwnedSession(req, res);
  if (!session) return;
  await session.deleteOne();
  res.json({ message: 'Interview session deleted' });
};
