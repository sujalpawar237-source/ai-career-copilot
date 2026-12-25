import mongoose from 'mongoose';

const jobDescriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    company: { type: String, trim: true, maxlength: 160, default: '' },
    location: { type: String, trim: true, maxlength: 160, default: '' },
    description: { type: String, required: true, maxlength: 50000 },
    normalizedText: { type: String, select: false },
    extractedSkills: [{ type: String, trim: true, maxlength: 80 }],
    embedding: { type: [Number], default: undefined }
  },
  { timestamps: true }
);

jobDescriptionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('JobDescription', jobDescriptionSchema);
