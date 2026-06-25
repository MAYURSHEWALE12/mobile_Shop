import mongoose from 'mongoose';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Client from '../models/Client.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import AuditLog from '../models/AuditLog.js';

const addMonths = (date, months) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

export const createPlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.create(req.body);
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find({ isActive: true });
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updatePlan = async (req, res) => {
  try {
    const plan = await SubscriptionPlan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    res.json(plan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createClient = async (req, res) => {
  try {
    const { businessName, ownerName, email, phone, password, planId } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(400).json({ message: 'Invalid plan' });

    const client = await Client.create({
      businessName, ownerName, email, phone,
      subscriptionPlan: planId,
      subscriptionStart: new Date(),
      subscriptionEnd: addMonths(new Date(), plan.durationMonths),
      features: plan.features,
      maxStores: plan.features.maxStores,
      maxUsers: plan.features.maxUsers,
    });

    await User.create({
      name: ownerName, email, phone, password: hashedPassword,
      role: 'client_admin', clientId: client._id, isActive: true,
    });

    await AuditLog.create({ action: 'CLIENT_CREATE', resource: 'Client', resourceId: client._id, details: { businessName } });
    res.status(201).json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSubscription = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(400).json({ message: 'Invalid plan' });

    const client = await Client.findByIdAndUpdate(req.params.id, {
      subscriptionPlan: planId,
      subscriptionStart: new Date(),
      subscriptionEnd: addMonths(new Date(), plan.durationMonths),
      features: plan.features,
      maxStores: plan.features.maxStores,
      maxUsers: plan.features.maxUsers,
      status: 'active',
    }, { new: true });

    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getClientFeatureAccess = async (req, res) => {
  try {
    const client = await Client.findById(req.user.clientId);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json({ features: client.features, plan: client.subscriptionPlan, status: client.status });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllClients = async (req, res) => {
  try {
    const clients = await Client.find().populate('subscriptionPlan').sort({ createdAt: -1 });
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const suspendClient = async (req, res) => {
  try {
    const { status = 'suspended' } = req.body;
    const client = await Client.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!client) return res.status(404).json({ message: 'Client not found' });
    await AuditLog.create({ action: 'CLIENT_SUSPEND', resource: 'Client', resourceId: client._id, details: { status } });
    res.json({ success: true, data: client });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getClientFeatureAccessAdmin = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id).populate('subscriptionPlan');
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json({ success: true, data: { features: client.features, plan: client.subscriptionPlan, status: client.status } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getSuperAdminDashboard = async (req, res) => {
  try {
    const clientsCount = await Client.countDocuments();
    const activeClientsCount = await Client.countDocuments({ status: 'active' });
    const plansCount = await SubscriptionPlan.countDocuments();
    const totalUsers = await User.countDocuments();
    res.json({
      success: true,
      data: {
        clientsCount,
        activeClientsCount,
        plansCount,
        totalUsers
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

