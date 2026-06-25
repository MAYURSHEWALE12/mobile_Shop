import Sale from '../models/Sale.js';
import Inventory from '../models/Inventory.js';
import Expense from '../models/Expense.js';
import Vendor from '../models/Vendor.js';

export const getSalesReport = async (req, res) => {
  try {
    const { period = 'daily', startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId, status: 'completed' };
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const sales = await Sale.find(filter).sort({ createdAt: -1 });
    const totalSales = sales.length;
    const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalGST = sales.reduce((sum, s) => sum + (s.gstAmount || 0), 0);
    const byPaymentMethod = {};
    sales.forEach(s => { byPaymentMethod[s.paymentMethod] = (byPaymentMethod[s.paymentMethod] || 0) + s.totalAmount; });

    res.json({ totalSales, totalRevenue, totalGST, byPaymentMethod, sales: sales.slice(0, 100) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInventoryReport = async (req, res) => {
  try {
    const filter = { clientId: req.user.clientId };
    const all = await Inventory.find(filter);
    const lowStock = await Inventory.find({ ...filter, status: 'available' }).limit(20);
    const deadStock = await Inventory.find({ ...filter, status: 'available', createdAt: { $lte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) } });
    const fastMoving = await Inventory.find({ ...filter, status: 'sold', soldDate: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });

    res.json({
      summary: {
        total: all.length,
        available: all.filter(i => i.status === 'available').length,
        sold: all.filter(i => i.status === 'sold').length,
        damaged: all.filter(i => i.status === 'damaged').length,
      },
      lowStock: lowStock.slice(0, 10),
      deadStock: deadStock.slice(0, 10),
      fastMoving: fastMoving.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId };
    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const sales = await Sale.find({ ...filter, ...(startDate || endDate ? { createdAt: dateFilter } : {}) });
    const expenses = await Expense.find({ ...filter, ...(startDate || endDate ? { expenseDate: dateFilter } : {}) });

    const revenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const expenseTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = revenue - expenseTotal;

    res.json({ revenue, expenses: expenseTotal, profit, margin: revenue ? ((profit / revenue) * 100).toFixed(2) : 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getVendorReport = async (req, res) => {
  try {
    const vendors = await Vendor.find({ clientId: req.user.clientId });
    res.json({
      totalVendors: vendors.length,
      totalOutstanding: vendors.reduce((sum, v) => sum + (v.outstandingBalance || 0), 0),
      totalDue: vendors.reduce((sum, v) => sum + (v.totalDue || 0), 0),
      vendors: vendors.map(v => ({ id: v._id, name: v.name, outstanding: v.outstandingBalance, due: v.totalDue })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
