import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  matchJob,
  skillGap,
  updateJob
} from '../controllers/jobController.js';

const router = Router();
router.use(auth);

router.post('/', asyncHandler(createJob));
router.get('/', asyncHandler(listJobs));
router.get('/:id', asyncHandler(getJob));
router.put('/:id', asyncHandler(updateJob));
router.delete('/:id', asyncHandler(deleteJob));
router.post('/:id/match', asyncHandler(matchJob));
router.post('/:id/skill-gap', asyncHandler(skillGap));

export default router;
