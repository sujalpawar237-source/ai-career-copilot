import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { upload } from '../utils/upload.js';
import {
  analyzeResumeById,
  deleteResume,
  getResume,
  improveResumeById,
  listResumes,
  uploadResume
} from '../controllers/resumeController.js';

const router = Router();
router.use(auth);

router.post('/', upload.single('file'), asyncHandler(uploadResume));
router.get('/', asyncHandler(listResumes));
router.get('/:id', asyncHandler(getResume));
router.delete('/:id', asyncHandler(deleteResume));
router.post('/:id/analyze', asyncHandler(analyzeResumeById));
router.post('/:id/improve', asyncHandler(improveResumeById));

export default router;
