import { Router } from 'express';
import AuditLog from '../models/AuditLog.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.user.role !== 'super_admin') {
      filter.clientId = req.user.clientId;
    }
    const logs = await AuditLog.find(filter)
      .populate({ path: 'userId', select: 'name email role' })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
