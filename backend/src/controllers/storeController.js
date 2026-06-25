import Client from '../models/Client.js';

export const getClientProfile = async (req, res) => {
  try {
    const client = await Client.findById(req.user.clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }
    res.json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateClientProfile = async (req, res) => {
  try {
    const { businessName, ownerName, email, phone, address, gstNumber, logo, upiId, bankName, accountNumber, ifscCode, paymentQrCode } = req.body;
    const client = await Client.findById(req.user.clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    client.businessName = businessName !== undefined ? businessName : client.businessName;
    client.ownerName = ownerName !== undefined ? ownerName : client.ownerName;
    client.email = email !== undefined ? email : client.email;
    client.phone = phone !== undefined ? phone : client.phone;
    client.address = address !== undefined ? address : client.address;
    client.gstNumber = gstNumber !== undefined ? gstNumber : client.gstNumber;
    client.logo = logo !== undefined ? logo : client.logo;
    client.upiId = upiId !== undefined ? upiId : client.upiId;
    client.bankName = bankName !== undefined ? bankName : client.bankName;
    client.accountNumber = accountNumber !== undefined ? accountNumber : client.accountNumber;
    client.ifscCode = ifscCode !== undefined ? ifscCode : client.ifscCode;
    client.paymentQrCode = paymentQrCode !== undefined ? paymentQrCode : client.paymentQrCode;


    await client.save();

    res.json({ message: 'Profile updated successfully', client });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
