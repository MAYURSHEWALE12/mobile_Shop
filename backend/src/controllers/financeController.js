import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import Sale from '../models/Sale.js';
import Purchase from '../models/Purchase.js';

export const getCashFlow = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId };
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const sales = await Sale.find({ ...filter, status: 'completed' });
    const purchases = await Purchase.find(filter);
    const expenses = await Expense.find(filter);

    const totalSales = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalPurchases = purchases.reduce((sum, p) => sum + p.totalAmount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = totalSales - totalPurchases - totalExpenses;

    res.json({ totalSales, totalPurchases, totalExpenses, profit, netBalance: profit });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addExpense = async (req, res) => {
  try {
    const expense = await Expense.create({ ...req.body, clientId: req.user.clientId, createdBy: req.user.id });
    await Payment.create({
      clientId: req.user.clientId, relatedTo: 'expense', relatedId: expense._id,
      amount: expense.amount, method: expense.paymentMethod, type: 'outgoing', category: expense.category,
    });
    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getExpenses = async (req, res) => {
  try {
    const { category, startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId };
    if (category) filter.category = category;
    if (startDate || endDate) {
      filter.expenseDate = {};
      if (startDate) filter.expenseDate.$gte = new Date(startDate);
      if (endDate) filter.expenseDate.$lte = new Date(endDate);
    }
    const expenses = await Expense.find(filter).sort({ expenseDate: -1 }).limit(200);
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    res.json({ items: expenses, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getIncome = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId, type: 'incoming' };
    if (startDate || endDate) {
      filter.paymentDate = {};
      if (startDate) filter.paymentDate.$gte = new Date(startDate);
      if (endDate) filter.paymentDate.$lte = new Date(endDate);
    }
    const payments = await Payment.find(filter).sort({ paymentDate: -1 }).limit(200);
    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    res.json({ items: payments, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFinanceReports = async (req, res) => {
  try {
    const { type = 'monthly' } = req.query;
    const sales = await Sale.find({ clientId: req.user.clientId }).lean();
    const expenses = await Expense.find({ clientId: req.user.clientId }).lean();
    
    const buckets = {};
    
    const getBucketKey = (dateStr) => {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'unknown';
      if (type === 'daily') return date.toISOString().split('T')[0];
      if (type === 'weekly') {
        const oneJan = new Date(date.getFullYear(), 0, 1);
        const numberOfDays = Math.floor((date - oneJan) / (24 * 60 * 60 * 1000));
        const week = Math.ceil((date.getDay() + 1 + numberOfDays) / 7);
        return `${date.getFullYear()}-W${week}`;
      }
      if (type === 'yearly') return `${date.getFullYear()}`;
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    };
    
    sales.forEach(s => {
      const key = getBucketKey(s.createdAt);
      if (!buckets[key]) buckets[key] = { income: 0, expense: 0, profit: 0 };
      buckets[key].income += (s.totalAmount || 0);
    });
    
    expenses.forEach(e => {
      const key = getBucketKey(e.createdAt || e.expenseDate);
      if (!buckets[key]) buckets[key] = { income: 0, expense: 0, profit: 0 };
      buckets[key].expense += (e.amount || 0);
    });
    
    Object.keys(buckets).forEach(key => {
      buckets[key].profit = buckets[key].income - buckets[key].expense;
    });
    
    const sortedKeys = Object.keys(buckets).sort();
    const reportData = sortedKeys.map(key => ({
      period: key,
      ...buckets[key]
    }));
    
    res.json({ success: true, data: reportData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
