import { Router } from 'express';
import { createClient, getAllClients, updateSubscription } from '../controllers/subscriptionController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.use(authorize('super_admin'));
router.get('/', getAllClients);
router.post('/create', createClient);
router.put('/:id/subscription', updateSubscription);

export default router;
