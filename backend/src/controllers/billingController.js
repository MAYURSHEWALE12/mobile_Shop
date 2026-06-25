import Sale from '../models/Sale.js';
import Inventory from '../models/Inventory.js';
import Customer from '../models/Customer.js';
import Payment from '../models/Payment.js';
import Client from '../models/Client.js';
import { generateInvoiceNumber } from '../utils/generators.js';
import { generateInvoicePDF } from '../utils/pdf.js';
import AuditLog from '../models/AuditLog.js';


export const createInvoice = async (req, res) => {
  try {
    const { customerId, customerName, customerPhone, customerEmail, items, paymentMethod, discount, gstPercentage, paidAmount, notes } = req.body;
    let subtotal = 0;
    const saleItems = [];

    for (const item of items) {
      const invItem = await Inventory.findOne({ _id: item.inventoryId, clientId: req.user.clientId, status: 'available' });
      if (!invItem) return res.status(400).json({ message: `Item ${item.inventoryId} not available` });

      subtotal += invItem.sellingPrice;
      saleItems.push({
        inventoryId: invItem._id,
        productId: invItem.productId,
        imei: invItem.imei,
        brand: item.brand,
        model: item.model,
        storage: invItem.storage,
        ram: invItem.ram,
        color: invItem.color,
        sellingPrice: invItem.sellingPrice,
        purchasePrice: invItem.purchasePrice,
        warrantyMonths: invItem.warrantyMonths,
      });
    }

    const gstAmount = gstPercentage ? (subtotal * gstPercentage) / 100 : 0;
    const totalAmount = subtotal + gstAmount - (discount || 0);
    const invoiceNumber = generateInvoiceNumber();

    const finalPaid = paidAmount !== undefined ? Number(paidAmount) : totalAmount;
    const dueAmount = totalAmount - finalPaid;
    const paymentStatus = dueAmount <= 0 ? 'paid' : finalPaid > 0 ? 'partial' : 'due';

    let finalCustomerId = customerId;

    if (customerPhone) {
      // Find or create customer dynamically by phone
      let customerRecord = await Customer.findOne({ phone: customerPhone, clientId: req.user.clientId });
      if (!customerRecord) {
        customerRecord = await Customer.create({
          clientId: req.user.clientId,
          name: customerName || 'Walk-in Customer',
          phone: customerPhone,
          email: customerEmail,
          totalPurchases: 1,
          totalAmount: totalAmount,
          lastPurchaseDate: new Date(),
        });
      } else {
        customerRecord.totalPurchases += 1;
        customerRecord.totalAmount += totalAmount;
        customerRecord.lastPurchaseDate = new Date();
        if (customerName && customerRecord.name === 'Walk-in Customer') {
          customerRecord.name = customerName;
        }
        if (customerEmail && !customerRecord.email) {
          customerRecord.email = customerEmail;
        }
        await customerRecord.save();
      }
      finalCustomerId = customerRecord._id;
    }

    const sale = await Sale.create({
      clientId: req.user.clientId,
      invoiceNumber,
      customerId: finalCustomerId, customerName, customerPhone,
      items: saleItems,
      subtotal, gstAmount, gstPercentage, discount, totalAmount,
      paymentMethod, paidAmount: finalPaid, dueAmount, paymentStatus, notes,
    });

    await Inventory.updateMany(
      { _id: { $in: items.map(i => i.inventoryId) } },
      { status: 'sold', soldDate: new Date(), soldPrice: totalAmount }
    );

    if (finalPaid > 0) {
      await Payment.create({
        clientId: req.user.clientId, relatedTo: 'sale', relatedId: sale._id,
        amount: finalPaid, method: paymentMethod, type: 'incoming', paymentDate: new Date(),
      });
    }

    await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'SALE_CREATE', resource: 'Sale', resourceId: sale._id, details: { invoiceNumber, totalAmount } });
    res.status(201).json(sale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateInvoice = async (req, res) => {
  try {
    const sale = await Sale.findOneAndUpdate(
      { _id: req.params.id, clientId: req.user.clientId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!sale) return res.status(404).json({ message: 'Invoice not found' });
    await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'SALE_UPDATE', resource: 'Sale', resourceId: sale._id });
    res.json(sale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const sendReceipt = async (req, res) => {
  try {
    const sale = await Sale.findOne({ _id: req.params.id, clientId: req.user.clientId });
    if (!sale) return res.status(404).json({ message: 'Invoice not found' });
    sale.receiptSent = true;
    await sale.save();
    res.json({ message: 'Receipt sent', sale });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInvoicePDF = async (req, res) => {
  try {
    const sale = await Sale.findOne({ _id: req.params.id, clientId: req.user.clientId }).populate('items.productId');
    if (!sale) return res.status(404).json({ message: 'Invoice not found' });
    const client = await Client.findById(sale.clientId);
    const pdfBuffer = await generateInvoicePDF(sale, client, { template: req.query.template || 'a4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${sale.invoiceNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const getAllInvoices = async (req, res) => {
  try {
    const { page = 1, limit = 50, startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId };
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    const sales = await Sale.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Sale.countDocuments(filter);
    res.json({ items: sales, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInvoiceById = async (req, res) => {
  try {
    const sale = await Sale.findOne({ _id: req.params.id, clientId: req.user.clientId }).populate('items.productId');
    if (!sale) return res.status(404).json({ message: 'Invoice not found' });
    res.json(sale);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
