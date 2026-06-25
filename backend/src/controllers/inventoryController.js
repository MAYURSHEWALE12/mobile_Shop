import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import Brand from '../models/Brand.js';
import { generateQRCode, generateBarcode } from '../utils/generators.js';
import AuditLog from '../models/AuditLog.js';
import QRCode from 'qrcode';

export const addStock = async (req, res) => {
  try {
    const { brandId, productId, imei, storage, ram, color, purchasePrice, sellingPrice, vendorId, warrantyMonths } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(400).json({ message: `Product not found with id: ${productId}` });

    const imeiList = typeof imei === 'string'
      ? imei.split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
      : [imei];

    if (imeiList.length === 0) {
      return res.status(400).json({ message: 'At least one IMEI is required' });
    }

    const createdItems = [];
    for (const singleImei of imeiList) {
      const qrCode = await generateQRCode({ productId, imei: singleImei, model: product.model });
      const barcode = generateBarcode(singleImei);

      const item = await Inventory.create({
        clientId: req.user.clientId,
        productId, brandId: product.brandId, imei: singleImei, qrCode, barcode,
        storage, ram, color, purchasePrice, sellingPrice, vendorId, warrantyMonths,
      });

      await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'STOCK_ADD', resource: 'Inventory', resourceId: item._id });
      
      const populated = await Inventory.findById(item._id).populate('productId brandId');
      createdItems.push(populated);
    }

    res.status(201).json(createdItems);
  } catch (error) {
    console.error('addStock error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

export const updateStock = async (req, res) => {
  try {
    const item = await Inventory.findOneAndUpdate(
      { _id: req.params.id, clientId: req.user.clientId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Stock item not found' });
    await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'STOCK_UPDATE', resource: 'Inventory', resourceId: item._id });
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteStock = async (req, res) => {
  try {
    const item = await Inventory.findOneAndDelete({ _id: req.params.id, clientId: req.user.clientId });
    if (!item) return res.status(404).json({ message: 'Stock item not found' });
    await AuditLog.create({ clientId: req.user.clientId, userId: req.user.id, action: 'STOCK_DELETE', resource: 'Inventory', resourceId: req.params.id });
    res.json({ message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const scanStock = async (req, res) => {
  try {
    const { query } = req.query;
    const item = await Inventory.findOne({
      clientId: req.user.clientId,
      $or: [
        { imei: query },
        { barcode: query }
      ]
    }).populate('productId brandId');
    if (!item) return res.status(404).json({ message: 'Stock not found' });
    if (item.status === 'sold') {
      return res.status(400).json({ message: 'This item has already been sold.' });
    }
    if (item.status !== 'available') {
      return res.status(400).json({ message: `This item is not available (Status: ${item.status}).` });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStockReports = async (req, res) => {
  try {
    const { status, brand, category, startDate, endDate } = req.query;
    const filter = { clientId: req.user.clientId };
    if (status) filter.status = status;
    if (brand) filter.brandId = brand;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const items = await Inventory.find(filter)
      .populate('productId brandId vendorId')
      .sort({ createdAt: -1 })
      .limit(500);

    const summary = {
      total: items.length,
      available: items.filter(i => i.status === 'available').length,
      sold: items.filter(i => i.status === 'sold').length,
      damaged: items.filter(i => i.status === 'damaged').length,
      returned: items.filter(i => i.status === 'returned').length,
      totalValue: items.reduce((sum, i) => sum + (i.purchasePrice || 0), 0),
      totalSellingValue: items.reduce((sum, i) => sum + (i.sellingPrice || 0), 0),
    };

    res.json({ items, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllStock = async (req, res) => {
  try {
    const { page = 1, limit = 50, status, search } = req.query;
    const filter = { clientId: req.user.clientId };
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { imei: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
      ];
    }
    const items = await Inventory.find(filter)
      .populate({ path: 'productId', select: 'model category' })
      .populate({ path: 'brandId', select: 'name' })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Inventory.countDocuments(filter);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const bulkUploadStock = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a CSV file' });
    }
    const csvData = req.file.buffer.toString('utf8');
    const lines = csvData.split(/\r?\n/);
    if (lines.length < 2) {
      return res.status(400).json({ message: 'Empty CSV file' });
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const itemsCreated = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = line.split(',').map(v => v.trim());
      if (values.length < headers.length) continue;

      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index];
      });

      let brandObj = null;
      if (row.brand) {
        brandObj = await Brand.findOne({ name: { $regex: new RegExp(`^${row.brand}$`, 'i') } });
        if (!brandObj) {
          brandObj = await Brand.create({ name: row.brand });
        }
      }

      let productObj = null;
      if (row.model) {
        productObj = await Product.findOne({ model: { $regex: new RegExp(`^${row.model}$`, 'i') } });
        if (!productObj) {
          productObj = await Product.create({
            brandId: brandObj ? brandObj._id : null,
            model: row.model,
            category: row.category || 'smartphone',
          });
        }
      }

      if (!productObj) {
        errors.push(`Row ${i}: Model and Brand are required.`);
        continue;
      }

      const qrCode = await generateQRCode({ productId: productObj._id, imei: row.imei, model: productObj.model });
      const barcode = generateBarcode(row.imei || `GEN-${Date.now()}-${i}`);

      const item = await Inventory.create({
        clientId: req.user.clientId,
        productId: productObj._id,
        brandId: brandObj ? brandObj._id : null,
        imei: row.imei,
        storage: row.storage,
        ram: row.ram,
        color: row.color,
        purchasePrice: Number(row.purchaseprice || 0),
        sellingPrice: Number(row.sellingprice || 0),
        status: 'available',
        qrCode,
        barcode,
      });

      itemsCreated.push(item);
    }

    await AuditLog.create({
      clientId: req.user.clientId,
      userId: req.user.id,
      action: 'STOCK_BULK_UPLOAD',
      resource: 'Inventory',
      details: { count: itemsCreated.length }
    });

    res.status(201).json({
      success: true,
      message: `Successfully imported ${itemsCreated.length} items.`,
      data: itemsCreated,
      errors
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getQRLabel = async (req, res) => {
  try {
    const item = await Inventory.findOne({ _id: req.params.id, clientId: req.user.clientId }).populate('productId brandId');
    if (!item) return res.status(404).json({ message: 'Stock item not found' });

    const qrData = {
      id: item._id,
      imei: item.imei,
      model: item.productId?.model,
      brand: item.brandId?.name,
      price: item.sellingPrice
    };
    
    const buffer = await QRCode.toBuffer(JSON.stringify(qrData));
    res.setHeader('Content-Type', 'image/png');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

