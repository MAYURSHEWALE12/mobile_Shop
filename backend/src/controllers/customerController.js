import Customer from '../models/Customer.js';
import Sale from '../models/Sale.js';

export const addCustomer = async (req, res) => {
  try {
    const existing = await Customer.findOne({ clientId: req.user.clientId, phone: req.body.phone });
    if (existing) return res.status(400).json({ message: 'Customer with this phone exists' });
    const customer = await Customer.create({ ...req.body, clientId: req.user.clientId });
    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCustomerHistory = async (req, res) => {
  try {
    if (req.params.id === 'walk-in') {
      const purchases = await Sale.find({
        clientId: req.user.clientId,
        $or: [
          { customerId: { $exists: false } },
          { customerId: null },
          { customerPhone: { $exists: false } },
          { customerPhone: '' }
        ]
      }).sort({ createdAt: -1 }).limit(50);
      return res.json({
        customer: {
          _id: 'walk-in',
          name: 'Walk-in Customer',
          phone: '—',
          email: '—',
          totalPurchases: purchases.length,
          totalAmount: purchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0),
          lastPurchaseDate: purchases[0]?.createdAt || null,
          isWalkIn: true
        },
        purchases
      });
    }
    const customer = await Customer.findOne({ _id: req.params.id, clientId: req.user.clientId });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    const purchases = await Sale.find({
      clientId: req.user.clientId,
      $or: [
        { customerId: customer._id },
        { customerPhone: customer.phone }
      ]
    }).sort({ createdAt: -1 }).limit(50);
    res.json({ customer, purchases });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const searchCustomers = async (req, res) => {
  try {
    const { q } = req.query;
    const customers = await Customer.find({
      clientId: req.user.clientId,
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ],
    }).limit(20);
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllCustomers = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const customers = await Customer.find({ clientId: req.user.clientId })
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    const total = await Customer.countDocuments({ clientId: req.user.clientId });

    // Compute Walk-in customer aggregated stats
    const walkInSales = await Sale.find({
      clientId: req.user.clientId,
      $or: [
        { customerId: { $exists: false } },
        { customerId: null },
        { customerPhone: { $exists: false } },
        { customerPhone: '' }
      ]
    });

    let walkInTotalSpent = 0;
    let walkInPurchases = 0;
    let walkInLastDate = null;
    walkInSales.forEach(s => {
      walkInTotalSpent += s.totalAmount || 0;
      walkInPurchases += 1;
      if (!walkInLastDate || s.createdAt > walkInLastDate) {
        walkInLastDate = s.createdAt;
      }
    });

    const walkInCustomer = {
      _id: 'walk-in',
      name: 'Walk-in Customer',
      phone: '—',
      email: '—',
      totalPurchases: walkInPurchases,
      totalAmount: walkInTotalSpent,
      lastPurchaseDate: walkInLastDate,
      address: '—',
      isWalkIn: true,
      invoiceNumbers: walkInSales.map(s => s.invoiceNumber)
    };

    // Populate invoiceNumbers for all registered customers
    const populatedCustomers = await Promise.all(customers.map(async (c) => {
      const sales = await Sale.find({
        clientId: req.user.clientId,
        $or: [
          { customerId: c._id },
          { customerPhone: c.phone }
        ]
      }, 'invoiceNumber');
      return {
        ...c.toObject(),
        invoiceNumbers: sales.map(s => s.invoiceNumber)
      };
    }));

    // If first page, prepend walk-in customer
    const items = Number(page) === 1 ? [walkInCustomer, ...populatedCustomers] : populatedCustomers;

    res.json({ items, total: total + 1, page: Number(page), pages: Math.ceil((total + 1) / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCustomerById = async (req, res) => {
  try {
    if (req.params.id === 'walk-in') {
      return res.json({
        _id: 'walk-in',
        name: 'Walk-in Customer',
        phone: '—',
        email: '—',
        isWalkIn: true
      });
    }
    const customer = await Customer.findOne({ _id: req.params.id, clientId: req.user.clientId });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, clientId: req.user.clientId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
