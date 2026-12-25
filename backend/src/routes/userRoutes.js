import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { updateProfile } from '../controllers/userController.js';
import { me } from '../controllers/authController.js';

const router = Router();
router.use(auth);
router.get('/me', asyncHandler(me));
router.put('/profile', asyncHandler(updateProfile));

export default router;
