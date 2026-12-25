import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDashboard } from '../controllers/dashboardController.js';

const router = Router();
router.use(auth);
router.get('/', asyncHandler(getDashboard));

export default router;
