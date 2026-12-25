import mongoose from 'mongoose';

const interviewQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['technical', 'hr'], required: true },
    category: { type: String, trim: true, maxlength: 120 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    question: { type: String, required: true, maxlength: 2000 },
    expectedPoints: [{ type: String, maxlength: 500 }],
    evaluationCriteria: { type: String, maxlength: 2000 },
    answer: { type: String, maxlength: 10000, default: '' },
    evaluation: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'JobDescription', default: null },
    title: { type: String, trim: true, maxlength: 160, default: 'Interview preparation' },
    type: { type: String, enum: ['technical', 'hr', 'mixed'], default: 'mixed' },
    status: { type: String, enum: ['draft', 'in_progress', 'completed'], default: 'draft', index: true },
    questions: [interviewQuestionSchema],
    overallScore: { type: Number, min: 0, max: 100 },
    overallFeedback: { type: String, maxlength: 4000 }
  },
  { timestamps: true }
);

interviewSessionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('InterviewSession', interviewSessionSchema);
