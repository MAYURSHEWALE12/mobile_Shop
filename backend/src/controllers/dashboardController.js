import Client from '../models/Client.js';
import User from '../models/User.js';
import Store from '../models/Store.js';
import Sale from '../models/Sale.js';
import Purchase from '../models/Purchase.js';
import Inventory from '../models/Inventory.js';
import mongoose from 'mongoose';

export const getDashboard = async (req, res) => {
  try {
    const clientId = req.user.clientId;
    const isSuperAdmin = req.user.role === 'super_admin';
    const clientObjectId = clientId ? new mongoose.Types.ObjectId(clientId) : null;

    if (isSuperAdmin) {
      const clients = await Client.find();
      const activeClients = clients.filter(c => c.status === 'active');
      const totalRevenue = await Sale.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]);
      res.json({
        totalClients: clients.length,
        activeClients: activeClients.length,
        expiredClients: clients.filter(c => c.status === 'expired').length,
        suspendedClients: clients.filter(c => c.status === 'suspended').length,
        monthlyRevenue: totalRevenue[0]?.total || 0,
        recentClients: clients.sort((a, b) => b.createdAt - a.createdAt).slice(0, 10),
      });
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todaySales = await Sale.find({ clientId, createdAt: { $gte: today } });
      const todayPurchases = await Purchase.find({ clientId, createdAt: { $gte: today } });
      const inventory = await Inventory.find({ clientId });
      const lowStockItems = inventory.filter(i => i.status === 'available').slice(0, 10);
      const outstanding = await Sale.find({ clientId, paymentStatus: { $in: ['due', 'partial'] } });

      // Calculate last 7 days weekly data
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      sevenDaysAgo.setHours(0, 0, 0, 0);

      const salesLast7Days = await Sale.aggregate([
        { $match: { clientId: clientObjectId, createdAt: { $gte: sevenDaysAgo }, status: 'completed' } },
        {
          $group: {
            _id: { $dayOfWeek: '$createdAt' },
            total: { $sum: '$totalAmount' }
          }
        }
      ]);

      const purchasesLast7Days = await Purchase.aggregate([
        { $match: { clientId: clientObjectId, createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dayOfWeek: '$createdAt' },
            total: { $sum: '$totalAmount' }
          }
        }
      ]);

      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weeklyData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayNum = d.getDay() + 1; // MongoDB $dayOfWeek is 1-indexed (1: Sun, 7: Sat)
        const dayName = daysOfWeek[d.getDay()];
        const saleForDay = salesLast7Days.find(s => s._id === dayNum);
        const purchaseForDay = purchasesLast7Days.find(p => p._id === dayNum);

        weeklyData.push({
          name: dayName,
          sales: saleForDay ? Number((saleForDay.total / 100000).toFixed(2)) : 0,
          purchase: purchaseForDay ? Number((purchaseForDay.total / 100000).toFixed(2)) : 0
        });
      }

      // Calculate stock alerts dynamically
      const Product = (await import('../models/Product.js')).default;
      const allProducts = await Product.find().populate('brandId');
      const stockCounts = await Inventory.aggregate([
        { $match: { clientId: clientObjectId, status: 'available' } },
        { $group: { _id: '$productId', count: { $sum: 1 } } }
      ]);

      const stockAlerts = [];
      const stockedProductIds = new Set(inventory.map(i => i.productId.toString()));

      for (const prod of allProducts) {
        if (!stockedProductIds.has(prod._id.toString())) continue; // Skip products never stocked by this tenant

        const stockInfo = stockCounts.find(s => s._id.toString() === prod._id.toString());
        const count = stockInfo ? stockInfo.count : 0;
        if (count === 0) {
          stockAlerts.push({
            name: `${prod.brandId?.name || ''} ${prod.model}`,
            status: 'out_of_stock',
            message: `${prod.brandId?.name || ''} ${prod.model} — out of stock`,
            count: 0
          });
        } else if (count <= 3) {
          stockAlerts.push({
            name: `${prod.brandId?.name || ''} ${prod.model}`,
            status: 'low_stock',
            message: `${prod.brandId?.name || ''} ${prod.model} — ${count} units left`,
            count
          });
        }
      }
      stockAlerts.sort((a, b) => a.count - b.count);

      res.json({
        todaySales: todaySales.reduce((s, i) => s + i.totalAmount, 0),
        todaySalesCount: todaySales.length,
        todayPurchases: todayPurchases.reduce((s, p) => s + p.totalAmount, 0),
        todayPurchaseCount: todayPurchases.length,
        totalInventory: inventory.filter(i => i.status === 'available').length,
        availableStock: inventory.filter(i => i.status === 'available').length,
        lowStockCount: lowStockItems.length,
        outstandingPayments: outstanding.reduce((s, i) => s + (i.dueAmount || 0), 0),
        recentTransactions: todaySales.slice(0, 10),
        weeklyData,
        stockAlerts: stockAlerts.slice(0, 5)
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
