import { Router } from 'express';
import { 
  createClient, 
  updateSubscription, 
  getClientFeatureAccessAdmin, 
  getSuperAdminDashboard, 
  suspendClient 
} from '../controllers/subscriptionController.js';
import { superAdminAuth } from '../middleware/auth.js';

const router = Router();

// Apply superAdminAuth middleware to all admin routes
router.use(superAdminAuth);

router.post('/clients/create', createClient);
router.put('/clients/:id/subscription', updateSubscription);
router.get('/clients/:id/feature-access', getClientFeatureAccessAdmin);
router.get('/dashboard', getSuperAdminDashboard);
router.put('/clients/:id/suspend', suspendClient);

export default router;
