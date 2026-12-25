import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    targetRole: { type: String, trim: true, maxlength: 120 },
    experienceLevel: { type: String, enum: ['fresher', 'junior', 'mid', 'senior', 'unspecified'], default: 'unspecified' },
    preferredLocations: [{ type: String, trim: true, maxlength: 120 }],
    skills: [{ type: String, trim: true, maxlength: 80 }],
    bio: { type: String, trim: true, maxlength: 1000 }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
