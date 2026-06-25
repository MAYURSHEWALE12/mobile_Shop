import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import authRoutes from './src/routes/auth.js';
import inventoryRoutes from './src/routes/inventory.js';
import billingRoutes from './src/routes/billing.js';
import customerRoutes from './src/routes/customer.js';
import vendorRoutes from './src/routes/vendor.js';
import financeRoutes from './src/routes/finance.js';
import reportRoutes from './src/routes/report.js';
import subscriptionRoutes from './src/routes/subscription.js';
import notificationRoutes from './src/routes/notification.js';
import brandRoutes from './src/routes/brand.js';
import storeRoutes from './src/routes/store.js';
import clientRoutes from './src/routes/client.js';
import adminRoutes from './src/routes/admin.js';
import auditRoutes from './src/routes/audit.js';

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 });

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/', apiLimiter);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/stock', inventoryRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/expenses', financeRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/audit-logs', auditRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const syncCustomersFromPastSales = async () => {
  try {
    const Sale = mongoose.model('Sale');
    const Customer = mongoose.model('Customer');
    const sales = await Sale.find({ customerPhone: { $exists: true, $ne: '' } });
    
    const groupedSales = {};
    for (const sale of sales) {
      if (!sale.clientId || !sale.customerPhone) continue;
      const key = `${sale.clientId}_${sale.customerPhone}`;
      if (!groupedSales[key]) {
        groupedSales[key] = {
          clientId: sale.clientId,
          phone: sale.customerPhone,
          name: sale.customerName || 'Walk-in Customer',
          totalPurchases: 0,
          totalAmount: 0,
          lastPurchaseDate: sale.createdAt
        };
      }
      groupedSales[key].totalPurchases += 1;
      groupedSales[key].totalAmount += sale.totalAmount;
      if (new Date(sale.createdAt) > new Date(groupedSales[key].lastPurchaseDate)) {
        groupedSales[key].lastPurchaseDate = sale.createdAt;
      }
      if (sale.customerName && sale.customerName !== 'Walk-in Customer') {
        groupedSales[key].name = sale.customerName;
      }
    }

    for (const key of Object.keys(groupedSales)) {
      const data = groupedSales[key];
      let customer = await Customer.findOne({ phone: data.phone, clientId: data.clientId });
      if (!customer) {
        customer = await Customer.create({
          clientId: data.clientId,
          name: data.name,
          phone: data.phone,
          totalPurchases: data.totalPurchases,
          totalAmount: data.totalAmount,
          lastPurchaseDate: data.lastPurchaseDate
        });
      } else if (customer.totalPurchases === 0) {
        customer.totalPurchases = data.totalPurchases;
        customer.totalAmount = data.totalAmount;
        customer.lastPurchaseDate = data.lastPurchaseDate;
        await customer.save();
      }
      // Link customer ID to past Sales
      await Sale.updateMany(
        { customerPhone: data.phone, clientId: data.clientId, customerId: { $in: [null, undefined] } },
        { customerId: customer._id }
      );
    }
    console.log('Customer sync migration completed successfully');
  } catch (err) {
    console.error('Customer sync migration error:', err);
  }
};

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mobile_billing')
  .then(async () => {
    console.log('MongoDB connected');
    try {
      await mongoose.connection.db.collection('inventories').dropIndex('imei_1');
      console.log('Successfully dropped unique imei_1 index');
    } catch (err) {
      console.log('Unique imei_1 index already dropped or not found');
    }
    try {
      await mongoose.connection.db.collection('sales').dropIndex('invoiceNumber_1');
      console.log('Successfully dropped unique invoiceNumber_1 index');
    } catch (err) {
      console.log('Unique invoiceNumber_1 index already dropped or not found');
    }
    try {
      await mongoose.connection.db.collection('purchases').dropIndex('poNumber_1');
      console.log('Successfully dropped unique poNumber_1 index');
    } catch (err) {
      console.log('Unique poNumber_1 index already dropped or not found');
    }
    syncCustomersFromPastSales();
  })

  .catch(err => console.error('MongoDB error:', err));


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
