import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getAnalysis, listAnalyses } from '../controllers/analysisController.js';

const router = Router();
router.use(auth);
router.get('/', asyncHandler(listAnalyses));
router.get('/:id', asyncHandler(getAnalysis));

export default router;
