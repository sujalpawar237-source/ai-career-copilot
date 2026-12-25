import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, trim: true, maxlength: 160, default: 'Untitled resume' },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    filePath: { type: String, required: true },
    extractedText: { type: String, select: false },
    wordCount: { type: Number, default: 0 },
    textPreview: { type: String, maxlength: 500 },
    extractionStatus: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
    extractionError: { type: String, maxlength: 500 },
    embedding: { type: [Number], default: undefined }
  },
  { timestamps: true }
);

resumeSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Resume', resumeSchema);
