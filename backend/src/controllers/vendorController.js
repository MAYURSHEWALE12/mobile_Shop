import Vendor from '../models/Vendor.js';
import Purchase from '../models/Purchase.js';
import Payment from '../models/Payment.js';
import { generatePONumber } from '../utils/generators.js';
import AuditLog from '../models/AuditLog.js';

export const createVendor = async (req, res) => {
  try {
    const vendor = await Vendor.create({ ...req.body, clientId: req.user.clientId });
    res.status(201).json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getVendors = async (req, res) => {
  try {
    const vendors = await Vendor.find({ clientId: req.user.clientId }).sort({ createdAt: -1 });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ _id: req.params.id, clientId: req.user.clientId });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });
    const purchases = await Purchase.find({ vendorId: vendor._id }).sort({ createdAt: -1 }).limit(50);
    
    // Fetch payments associated with either this vendor directly or their purchase orders
    const purchaseIds = purchases.map(p => p._id);
    const payments = await Payment.find({
      clientId: req.user.clientId,
      $or: [
        { relatedId: { $in: purchaseIds }, relatedTo: 'purchase' },
        { relatedId: vendor._id, relatedTo: 'vendor_payment' }
      ]
    }).sort({ paymentDate: -1, createdAt: -1 }).limit(50);

    res.json({ vendor, purchases, payments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findOneAndUpdate(
      { _id: req.params.id, clientId: req.user.clientId },
      req.body, { new: true, runValidators: true }
    );
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteVendor = async (req, res) => {
  try {
    await Vendor.findOneAndDelete({ _id: req.params.id, clientId: req.user.clientId });
    res.json({ message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createPurchaseOrder = async (req, res) => {
  try {
    const vendorId = req.params.id || req.body.vendorId;
    const { items, totalAmount, paidAmount } = req.body;
    const po = await Purchase.create({
      clientId: req.user.clientId,
      vendorId,
      poNumber: generatePONumber(),
      items, totalAmount, paidAmount,
      dueAmount: totalAmount - (paidAmount || 0),
      paymentStatus: paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid',
    });
    if (paidAmount > 0) {
      await Payment.create({
        clientId: req.user.clientId, relatedTo: 'purchase', relatedId: po._id,
        amount: paidAmount, method: 'bank_transfer', type: 'outgoing',
      });
    }
    await Vendor.findByIdAndUpdate(vendorId, { $inc: { outstandingBalance: totalAmount, totalDue: totalAmount - (paidAmount || 0), totalPaid: paidAmount || 0 } });
    await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'PURCHASE_CREATE', resource: 'Purchase', resourceId: po._id });
    res.status(201).json(po);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPurchaseOrders = async (req, res) => {
  try {
    const purchases = await Purchase.find({ clientId: req.user.clientId })
      .populate('vendorId')
      .sort({ createdAt: -1 });
    res.json(purchases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getVendorPayments = async (req, res) => {
  try {
    const filter = { clientId: req.user.clientId };
    if (req.params.id) {
      const purchases = await Purchase.find({ vendorId: req.params.id, clientId: req.user.clientId }).select('_id');
      const purchaseIds = purchases.map(p => p._id);
      
      filter.$or = [
        { relatedId: { $in: purchaseIds }, relatedTo: 'purchase' },
        { relatedId: req.params.id, relatedTo: 'vendor_payment' }
      ];
    } else {
      filter.relatedTo = { $in: ['purchase', 'vendor_payment'] };
    }
    
    const payments = await Payment.find(filter).sort({ paymentDate: -1 }).limit(100);
    const resolved = [];
    for (const p of payments) {
      let vendorName = 'Unknown Supplier';
      if (p.relatedTo === 'vendor_payment') {
        const v = await Vendor.findById(p.relatedId);
        if (v) vendorName = v.company || v.name;
      } else if (p.relatedTo === 'purchase') {
        const po = await Purchase.findById(p.relatedId).populate('vendorId');
        if (po && po.vendorId) {
          vendorName = po.vendorId.company || po.vendorId.name;
        }
      }
      resolved.push({ ...p.toObject(), vendorName });
    }
    res.json(resolved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const payVendorDues = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, method, reference, notes } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid payment amount' });
    }

    const vendor = await Vendor.findOne({ _id: id, clientId: req.user.clientId });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const payment = await Payment.create({
      clientId: req.user.clientId,
      relatedTo: 'vendor_payment',
      relatedId: vendor._id,
      amount,
      method: method || 'bank_transfer',
      type: 'outgoing',
      reference,
      notes,
    });

    vendor.outstandingBalance = Math.max(0, vendor.outstandingBalance - amount);
    vendor.totalDue = Math.max(0, vendor.totalDue - amount);
    vendor.totalPaid += amount;
    await vendor.save();

    // Distribute payment to vendor's unpaid/partially paid purchase orders
    let remainingAmount = amount;
    const unpaidPOs = await Purchase.find({
      vendorId: vendor._id,
      clientId: req.user.clientId,
      paymentStatus: { $in: ['unpaid', 'partial'] }
    }).sort({ createdAt: 1 });

    for (const po of unpaidPOs) {
      if (remainingAmount <= 0) break;
      const poDue = po.totalAmount - (po.paidAmount || 0);
      if (poDue <= 0) continue;

      if (remainingAmount >= poDue) {
        po.paidAmount = po.totalAmount;
        po.dueAmount = 0;
        po.paymentStatus = 'paid';
        remainingAmount -= poDue;
      } else {
        po.paidAmount = (po.paidAmount || 0) + remainingAmount;
        po.dueAmount = po.totalAmount - po.paidAmount;
        po.paymentStatus = 'partial';
        remainingAmount = 0;
      }
      await po.save();
    }

    await AuditLog.create({
      clientId: req.user.clientId,
      userId: req.user.id,
      action: 'VENDOR_PAYMENT',
      resource: 'Vendor',
      resourceId: vendor._id,
    });

    res.json({ vendor, payment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updatePurchaseOrder = async (req, res) => {
  try {
    const { poId } = req.params;
    const { paymentStatus, status } = req.body;

    const po = await Purchase.findOne({ _id: poId, clientId: req.user.clientId });
    if (!po) return res.status(404).json({ message: 'Purchase Order not found' });

    const vendor = await Vendor.findById(po.vendorId);
    if (!vendor) return res.status(404).json({ message: 'Associated Vendor not found' });

    // Handle payment status update
    if (paymentStatus && paymentStatus !== po.paymentStatus) {
      if (paymentStatus === 'paid' && po.paymentStatus !== 'paid') {
        const remainingDue = po.totalAmount - (po.paidAmount || 0);
        po.paidAmount = po.totalAmount;
        po.dueAmount = 0;
        po.paymentStatus = 'paid';

        // Update vendor balances
        vendor.outstandingBalance = Math.max(0, vendor.outstandingBalance - remainingDue);
        vendor.totalDue = Math.max(0, vendor.totalDue - remainingDue);
        vendor.totalPaid += remainingDue;
        await vendor.save();

        // Create audit payment record
        await Payment.create({
          clientId: req.user.clientId,
          relatedTo: 'purchase',
          relatedId: po._id,
          amount: remainingDue,
          method: 'bank_transfer',
          type: 'outgoing',
          notes: `Paid remaining balance on PO ${po.poNumber}`
        });
      }
    }

    // Handle fulfillment status update
    if (status && status !== po.status) {
      po.status = status;
      if (status === 'received') {
        po.receivedDate = new Date();
      }
    }

    await po.save();

    await AuditLog.create({
      clientId: req.user.clientId,
      userId: req.user.id,
      action: 'PURCHASE_UPDATE',
      resource: 'Purchase',
      resourceId: po._id,
    });

    res.json(po);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
