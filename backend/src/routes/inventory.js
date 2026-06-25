import { Router } from 'express';
import { 
  addStock, 
  updateStock, 
  deleteStock, 
  scanStock, 
  getStockReports, 
  getAllStock, 
  bulkUploadStock, 
  getQRLabel 
} from '../controllers/inventoryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import multer from 'multer';

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.use(authenticate);
router.get('/', getAllStock);
router.post('/add', addStock);
router.post('/bulk-upload', upload.single('file'), bulkUploadStock);
router.put('/:id', updateStock);
router.delete('/:id', deleteStock);
router.get('/scan', scanStock);
router.get('/:id/qr', getQRLabel);
router.get('/reports', getStockReports);

export default router;
