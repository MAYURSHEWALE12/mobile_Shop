import { Router } from 'express';
import { getCashFlow, addExpense, getExpenses, getIncome, getFinanceReports } from '../controllers/financeController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/cashflow', getCashFlow);
router.get('/dashboard', getCashFlow);
router.post('/expense', addExpense);
router.post('/', addExpense);
router.get('/expenses', getExpenses);
router.get('/', getExpenses);
router.get('/income', getIncome);
router.get('/reports', getFinanceReports);

export default router;
