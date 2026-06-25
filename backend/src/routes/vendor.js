import { Router } from 'express';
import { 
  createVendor, 
  getVendors, 
  getVendor, 
  updateVendor, 
  deleteVendor, 
  createPurchaseOrder, 
  getPurchaseOrders,
  getVendorPayments,
  payVendorDues,
  updatePurchaseOrder
} from '../controllers/vendorController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', getVendors);
router.post('/', createVendor);
router.post('/add', createVendor);
router.get('/payments', getVendorPayments);
router.get('/:id/payments', getVendorPayments);
router.post('/purchase-order', createPurchaseOrder);
router.post('/:id/purchase-order', createPurchaseOrder);
router.get('/purchase-orders', getPurchaseOrders);
router.put('/purchase-orders/:poId', updatePurchaseOrder);
router.post('/:id/pay', payVendorDues);
router.get('/:id', getVendor);
router.put('/:id', updateVendor);
router.delete('/:id', deleteVendor);

export default router;
