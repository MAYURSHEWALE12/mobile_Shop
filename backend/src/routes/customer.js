import { Router } from 'express';
import { 
  addCustomer, 
  getCustomerHistory, 
  searchCustomers, 
  getAllCustomers, 
  getCustomerById, 
  updateCustomer 
} from '../controllers/customerController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', getAllCustomers);
router.post('/', addCustomer);
router.post('/add', addCustomer);
router.get('/search', searchCustomers);
router.get('/:id', getCustomerById);
router.put('/:id', updateCustomer);
router.get('/:id/history', getCustomerHistory);

export default router;
