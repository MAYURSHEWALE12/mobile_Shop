import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { getClientProfile, updateClientProfile } from '../controllers/storeController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/dashboard', getDashboard);
router.get('/profile', getClientProfile);
router.put('/profile', updateClientProfile);

export default router;

