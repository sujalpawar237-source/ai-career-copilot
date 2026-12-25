import { Router } from 'express';
import auth from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { clearChat, getChatHistory, sendMessage } from '../controllers/chatController.js';

const router = Router();
router.use(auth);
router.post('/', asyncHandler(sendMessage));
router.get('/history', asyncHandler(getChatHistory));
router.delete('/history', asyncHandler(clearChat));

export default router;
