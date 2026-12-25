import mongoose from 'mongoose';

const chatHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: { type: String, required: true, index: true, maxlength: 100 },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 10000 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

chatHistorySchema.index({ user: 1, sessionId: 1, createdAt: 1 });

export default mongoose.model('ChatHistory', chatHistorySchema);
