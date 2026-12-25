import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  deleteSession,
  evaluateSession,
  generateSession,
  getSession,
  listSessions,
  saveAnswer
} from '../controllers/interviewController.js';

const router = Router();
router.use(auth);

router.post('/generate', asyncHandler(generateSession));
router.get('/', asyncHandler(listSessions));
router.get('/:id', asyncHandler(getSession));
router.put('/:id/questions/:questionId/answer', asyncHandler(saveAnswer));
router.post('/:id/evaluate', asyncHandler(evaluateSession));
router.delete('/:id', asyncHandler(deleteSession));

export default router;
