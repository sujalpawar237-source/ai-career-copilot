import mongoose from 'mongoose';

const resumeAnalysisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'JobDescription', default: null, index: true },
    analysisType: {
      type: String,
      enum: ['resume_analysis', 'job_match', 'skill_gap', 'resume_improvement'],
      required: true,
      index: true
    },
    compatibilityScore: { type: Number, min: 0, max: 100 },
    summary: { type: String, maxlength: 4000 },
    strengths: [{ type: String, maxlength: 500 }],
    weaknesses: [{ type: String, maxlength: 500 }],
    missingSkills: [{ type: String, trim: true, maxlength: 80 }],
    matchedSkills: [{ type: String, trim: true, maxlength: 80 }],
    recommendations: [{ type: mongoose.Schema.Types.Mixed }],
    payload: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

resumeAnalysisSchema.index({ user: 1, analysisType: 1, createdAt: -1 });

export default mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
