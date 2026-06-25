import { Router } from 'express';
import { 
  createInvoice, 
  updateInvoice, 
  sendReceipt, 
  getInvoicePDF, 
  getAllInvoices, 
  getInvoiceById 
} from '../controllers/billingController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', getAllInvoices);
router.get('/list', getAllInvoices);
router.post('/create', createInvoice);
router.put('/:id', updateInvoice);
router.post('/send-receipt/:id', sendReceipt);
router.post('/:id/send', sendReceipt);
router.get('/pdf/:id', getInvoicePDF);
router.get('/:id', getInvoiceById);

export default router;
