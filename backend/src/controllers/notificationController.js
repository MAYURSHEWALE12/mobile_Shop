import Notification from '../models/Notification.js';

export const sendNotification = async (req, res) => {
  try {
    const notif = await Notification.create({ ...req.body, clientId: req.user.clientId, status: 'sent', sentAt: new Date() });
    res.status(201).json(notif);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ clientId: req.user.clientId }).sort({ createdAt: -1 }).limit(100);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
