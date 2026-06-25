import { Router } from 'express';
import { sendNotification, getNotifications } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', getNotifications);
router.post('/send', sendNotification);

export default router;
