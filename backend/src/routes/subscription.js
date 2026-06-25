import { Router } from 'express';
import { createPlan, getPlans, updatePlan, createClient, updateSubscription, getClientFeatureAccess, getAllClients } from '../controllers/subscriptionController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/plans', getPlans);
router.get('/feature-access', getClientFeatureAccess);
router.post('/plans', authorize('super_admin'), createPlan);
router.put('/plans/:id', authorize('super_admin'), updatePlan);
router.post('/client/create', authorize('super_admin'), createClient);
router.put('/client/subscription/:id', authorize('super_admin'), updateSubscription);
router.get('/clients', authorize('super_admin'), getAllClients);

export default router;
