import { Router } from 'express';
import Brand from '../models/Brand.js';
import Product from '../models/Product.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const brands = await Brand.find({ isActive: true }).sort({ name: 1 });
    res.json(brands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:brandId/products', async (req, res) => {
  try {
    const products = await Product.find({ brandId: req.params.brandId, isActive: true }).sort({ model: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
