import { Router } from 'express';
import { getSalesReport, getInventoryReport, getFinancialReport, getVendorReport } from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/sales', getSalesReport);
router.get('/inventory', getInventoryReport);
router.get('/financial', getFinancialReport);
router.get('/vendor', getVendorReport);
router.get('/vendors', getVendorReport);

export default router;
