import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import SubscriptionPlan from './src/models/SubscriptionPlan.js';
import Client from './src/models/Client.js';

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mobile_billing';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const existing = await User.findOne({ email: 'admin@mobilebilling.com' });
  if (existing) {
    console.log('Seed data already exists. Skipping.');
    await mongoose.disconnect();
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 10);

  const superAdmin = await User.create({
    name: 'Super Admin',
    email: 'admin@mobilebilling.com',
    password: hashedPassword,
    role: 'super_admin',
    isActive: true,
  });
  console.log('Super Admin created:', superAdmin.email);

  const plans = await SubscriptionPlan.insertMany([
    { name: 'Basic', code: 'basic', price: 999, durationMonths: 1, features: { maxStores: 1, maxUsers: 2, billing: true, inventory: true, whatsapp: false, reports: false, multiUser: false, apiAccess: false, customBranding: false } },
    { name: 'Professional', code: 'pro', price: 1999, durationMonths: 1, features: { maxStores: 3, maxUsers: 10, billing: true, inventory: true, whatsapp: true, reports: true, multiUser: true, apiAccess: false, customBranding: false } },
    { name: 'Enterprise', code: 'enterprise', price: 4999, durationMonths: 1, features: { maxStores: 10, maxUsers: 50, billing: true, inventory: true, whatsapp: true, reports: true, multiUser: true, apiAccess: true, customBranding: true } },
  ]);
  console.log('Plans created:', plans.length);

  const client = await Client.create({
    businessName: 'Demo Mobile Store',
    ownerName: 'Demo Owner',
    email: 'demo@store.com',
    phone: '9876543210',
    subscriptionPlan: plans[1]._id,
    status: 'active',
    subscriptionStart: new Date(),
    subscriptionEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    features: plans[1].features,
    maxStores: plans[1].features.maxStores,
    maxUsers: plans[1].features.maxUsers,
  });
  console.log('Demo client created:', client.businessName);

  const clientAdminPass = await bcrypt.hash('demo123', 10);
  await User.create({
    name: 'Demo Owner',
    email: 'demo@store.com',
    password: clientAdminPass,
    role: 'client_admin',
    clientId: client._id,
    isActive: true,
  });
  console.log('Client admin created: demo@store.com / demo123');

  await mongoose.disconnect();
  console.log('Seed complete');
}

seed().catch((err) => { console.error(err); process.exit(1); });
