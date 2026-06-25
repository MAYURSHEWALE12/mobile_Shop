/**
 * cleardata.js
 * Clears ALL business data from the DB.
 * Keeps:  super_admin user (admin@mobilebilling.com)
 * Clears: Sale, Purchase, Inventory, Expense, Customer, Vendor,
 *         Brand, Product, Payment, Notification, AuditLog, Store
 *         + removes the demo client and its client_admin user
 * Re-seeds: SubscriptionPlans (required for app)
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mobile_billing';

async function clearData() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB:', MONGO_URI);

  const db = mongoose.connection.db;

  // Collections to wipe completely
  const toClear = [
    'sales',
    'purchases',
    'inventories',
    'expenses',
    'customers',
    'vendors',
    'brands',
    'products',
    'payments',
    'notifications',
    'auditlogs',
    'stores',
    'clients',
  ];

  for (const col of toClear) {
    try {
      const result = await db.collection(col).deleteMany({});
      console.log(`🗑  Cleared [${col}] — ${result.deletedCount} docs removed`);
    } catch (e) {
      console.log(`⚠️  Skipped [${col}] — ${e.message}`);
    }
  }

  // Remove all users EXCEPT super_admin
  const userResult = await db.collection('users').deleteMany({ role: { $ne: 'super_admin' } });
  console.log(`🗑  Cleared [users] (non-super_admin) — ${userResult.deletedCount} docs removed`);

  // Verify super admin still exists
  const admin = await db.collection('users').findOne({ role: 'super_admin' });
  if (admin) {
    console.log(`\n✅ Super Admin preserved: ${admin.email}`);
  } else {
    console.log(`\n⚠️  Super Admin NOT found — running re-seed...`);

    const bcrypt = (await import('bcryptjs')).default;
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.collection('users').insertOne({
      name: 'Super Admin',
      email: 'admin@mobilebilling.com',
      password: hashedPassword,
      role: 'super_admin',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log(`✅ Super Admin re-created: admin@mobilebilling.com / admin123`);
  }

  // Re-seed subscription plans (app needs these)
  await db.collection('subscriptionplans').deleteMany({});
  await db.collection('subscriptionplans').insertMany([
    { name: 'Basic',        code: 'basic',      price: 999,  durationMonths: 1, isActive: true, features: { maxStores: 1,  maxUsers: 2,  billing: true, inventory: true, whatsapp: false, reports: false, multiUser: false, apiAccess: false, customBranding: false }, createdAt: new Date(), updatedAt: new Date() },
    { name: 'Professional', code: 'pro',        price: 1999, durationMonths: 1, isActive: true, features: { maxStores: 3,  maxUsers: 10, billing: true, inventory: true, whatsapp: true,  reports: true,  multiUser: true,  apiAccess: false, customBranding: false }, createdAt: new Date(), updatedAt: new Date() },
    { name: 'Enterprise',   code: 'enterprise', price: 4999, durationMonths: 1, isActive: true, features: { maxStores: 10, maxUsers: 50, billing: true, inventory: true, whatsapp: true,  reports: true,  multiUser: true,  apiAccess: true,  customBranding: true  }, createdAt: new Date(), updatedAt: new Date() },
  ]);
  console.log('✅ Subscription plans re-seeded (3 plans)');
 
  // Seed default brands and products so dropdowns have selectable options
  const appleId = new mongoose.Types.ObjectId();
  const samsungId = new mongoose.Types.ObjectId();
  const oneplusId = new mongoose.Types.ObjectId();
  const xiaomiId = new mongoose.Types.ObjectId();

  await db.collection('brands').insertMany([
    { _id: appleId, name: 'Apple', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { _id: samsungId, name: 'Samsung', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { _id: oneplusId, name: 'OnePlus', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { _id: xiaomiId, name: 'Xiaomi', isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]);

  await db.collection('products').insertMany([
    { brandId: appleId, model: 'iPhone 15 128GB', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: appleId, model: 'iPhone 15 Pro 256GB', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: appleId, model: 'iPhone 14 128GB', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: samsungId, model: 'Galaxy S24 Ultra', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: samsungId, model: 'Galaxy A55 5G', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: oneplusId, model: 'OnePlus 12', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: oneplusId, model: 'OnePlus Nord CE4', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { brandId: xiaomiId, model: 'Redmi Note 13 Pro', category: 'smartphone', isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]);
  console.log('✅ Default Brands and Products seeded');

  await mongoose.disconnect();

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Database cleared successfully!');
  console.log('  Login: admin@mobilebilling.com / admin123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

clearData().catch((err) => { console.error('❌ Error:', err); process.exit(1); });
