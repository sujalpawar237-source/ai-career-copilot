import path from 'path';
import fs from 'fs/promises';
import multer from 'multer';
import { ApiError } from './apiError.js';
import { uploadRoot } from '../config/uploads.js';

await fs.mkdir(uploadRoot, { recursive: true });

const maxSizeMb = Number(process.env.MAX_FILE_SIZE_MB || 5);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['application/pdf', 'application/x-pdf'];
  const extension = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(file.mimetype) && extension === '.pdf') return cb(null, true);
  cb(new ApiError(400, 'Only PDF files are supported'));
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxSizeMb * 1024 * 1024, files: 1 }
});
