import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export const generateInvoicePDF = (sale, clientInfo, options = {}) => {
  const template = options.template || 'a4';
  
  return new Promise(async (resolve, reject) => {
    let doc;
    try {
      if (template === 'thermal') {
        const estimatedHeight = 250 + (sale.items.length * 50);
        doc = new PDFDocument({ 
          size: [164, Math.max(450, estimatedHeight)], 
          margin: 10 
        });
        
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        doc.fontSize(10).text(clientInfo?.businessName || 'Mobile Store', { align: 'center', bold: true });
        doc.fontSize(6).text(`Invoice #: ${sale.invoiceNumber}`, { align: 'center' });
        doc.text(`Date: ${new Date(sale.createdAt).toLocaleDateString()}`, { align: 'center' });
        doc.moveDown(0.5);

        if (sale.customerName) {
          doc.text(`Cust: ${sale.customerName}`);
          if (sale.customerPhone) doc.text(`Ph: ${sale.customerPhone}`);
          doc.moveDown(0.5);
        }

        doc.text('--------------------------------', { align: 'center' });
        sale.items.forEach((item, i) => {
          doc.text(`${item.brand || ''} ${item.model || ''}`);
          doc.text(`IMEI: ${item.imei || 'N/A'}`);
          doc.text(`1 x Rs.${(item.sellingPrice || 0).toFixed(2)}`, { align: 'right' });
        });
        doc.text('--------------------------------', { align: 'center' });
 
        doc.text(`Subtotal: Rs.${(sale.subtotal || 0).toFixed(2)}`);
        if (sale.gstAmount) doc.text(`GST: Rs.${(sale.gstAmount || 0).toFixed(2)}`);
        if (sale.discount) doc.text(`Discount: Rs.${(sale.discount || 0).toFixed(2)}`);
        doc.fontSize(8).text(`TOTAL: Rs.${(sale.totalAmount || 0).toFixed(2)}`, { bold: true });
        doc.fontSize(6).text(`Pay Method: ${sale.paymentMethod ? sale.paymentMethod.toUpperCase() : 'N/A'}`);
        doc.moveDown();
        doc.text('Thank you for shopping!', { align: 'center' });
        doc.end();
      } else {
        // Premium Styled A4 PDF Template
        const verifyQrBuffer = await QRCode.toBuffer(`https://mobilestore.com/verify/${sale.invoiceNumber}`, { margin: 1, width: 120 });
        
        const businessName = clientInfo?.businessName || 'Mvs Electronics';
        const phone = clientInfo?.phone || '+91 98765 43210';
        const email = clientInfo?.email || 'mvselectronics@gmail.com';
        const address = clientInfo?.address || 'Pune, Maharashtra, India';
        const gstNumber = clientInfo?.gstNumber || '27ABCDE1234F1Z5';
        const upiId = clientInfo?.upiId || 'mvselectronics@upi';
        const logoInitials = businessName.split(' ').filter(Boolean).map(w => w[0]).join('').substring(0, 2).toUpperCase() || 'ME';

        let paymentQrBuffer;
        if (clientInfo?.paymentQrCode && clientInfo.paymentQrCode.startsWith('data:image')) {
          try {
            const base64Data = clientInfo.paymentQrCode.replace(/^data:image\/\w+;base64,/, '');
            paymentQrBuffer = Buffer.from(base64Data, 'base64');
          } catch (err) {
            console.error('Failed to parse uploaded QR code, falling back to generated', err);
            paymentQrBuffer = await QRCode.toBuffer(`upi://pay?pa=${upiId}&pn=${encodeURIComponent(businessName)}&am=${sale.totalAmount.toFixed(2)}&cu=INR`, { margin: 1, width: 120 });
          }
        } else {
          paymentQrBuffer = await QRCode.toBuffer(`upi://pay?pa=${upiId}&pn=${encodeURIComponent(businessName)}&am=${sale.totalAmount.toFixed(2)}&cu=INR`, { margin: 1, width: 120 });
        }

        let logoBuffer;
        if (clientInfo?.logo && clientInfo.logo.startsWith('data:image')) {
          try {
            const base64Data = clientInfo.logo.replace(/^data:image\/\w+;base64,/, '');
            logoBuffer = Buffer.from(base64Data, 'base64');
          } catch (err) {
            console.error('Failed to parse store logo for PDF', err);
          }
        }


        const subtotal = sale.subtotal || 0;
        const discount = sale.discount || 0;
        const taxableAmount = subtotal - discount;
        const cgst = Math.round(taxableAmount * 0.09);
        const sgst = Math.round(taxableAmount * 0.09);
        const grandTotal = taxableAmount + cgst + sgst;

        const numberToWords = (num) => {
          const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
          const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
          const translate = (n) => {
            let word = '';
            if (n >= 100) {
              word += a[Math.floor(n / 100)] + ' Hundred ';
              n %= 100;
            }
            if (n >= 20) {
              word += b[Math.floor(n / 10)] + ' ';
              n %= 10;
            }
            if (n > 0) {
              word += a[n] + ' ';
            }
            return word.trim();
          };
          const val = Math.round(num);
          if (val === 0) return 'Zero Rupees Only';
          let result = '';
          let temp = val;
          if (temp >= 100000) {
            result += translate(Math.floor(temp / 100000)) + ' Lakh ';
            temp %= 100000;
          }
          if (temp >= 1000) {
            result += translate(Math.floor(temp / 1000)) + ' Thousand ';
            temp %= 1000;
          }
          if (temp > 0) {
            result += translate(temp);
          }
          return result.trim() + ' Rupees Only';
        };

        doc = new PDFDocument({ size: 'A4', margin: 30 });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Header Left: Logo card + Store details
        if (logoBuffer) {
          try {
            doc.image(logoBuffer, 30, 30, { width: 44, height: 44 });
          } catch (err) {
            console.error('Failed to embed logo image into PDF, falling back to initials', err);
            doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(30, 30, 44, 44, 8).stroke();
            doc.fillColor('#6366F1').fontSize(16).font('Helvetica-Bold').text(logoInitials, 30, 43, { width: 44, align: 'center' });
          }
        } else {
          doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(30, 30, 44, 44, 8).stroke();
          doc.fillColor('#6366F1').fontSize(16).font('Helvetica-Bold').text(logoInitials, 30, 43, { width: 44, align: 'center' });
        }

        doc.fillColor('#1E293B').fontSize(13).font('Helvetica-Bold').text(businessName, 85, 30);
        doc.fontSize(8).font('Helvetica').fillColor('#64748B').text(address, 85, 45);
        doc.text(`Ph: ${phone}  |  Email: ${email}`, 85, 56);
        doc.fontSize(7).font('Helvetica-Bold').fillColor('#94A3B8').text(`GSTIN: ${gstNumber}`, 85, 67);

        // Header Right: Tax Invoice label + Info card
        doc.fillColor('#1E3A8A').fontSize(15).font('Helvetica-Bold').text('TAX INVOICE', 380, 30, { width: 185, align: 'right' });
        doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(365, 50, 200, 90, 10).stroke();

        doc.fillColor('#94A3B8').fontSize(8).font('Helvetica').text('Invoice #', 375, 58);
        doc.fillColor('#6366F1').font('Helvetica-Bold').text(sale.invoiceNumber, 480, 58, { width: 75, align: 'right' });
        
        doc.fillColor('#64748B').fontSize(7).font('Helvetica').text('Invoice Date', 375, 74);
        doc.fillColor('#1E293B').text(new Date(sale.createdAt).toLocaleDateString(), 480, 74, { width: 75, align: 'right' });
        
        doc.fillColor('#64748B').text('Due Date', 375, 87);
        doc.fillColor('#1E293B').text(new Date(sale.createdAt).toLocaleDateString(), 480, 87, { width: 75, align: 'right' });
        
        doc.fillColor('#64748B').text('Payment Method', 375, 100);
        doc.fillColor('#1E293B').text(sale.paymentMethod ? sale.paymentMethod.toUpperCase() : 'CASH', 480, 100, { width: 75, align: 'right' });
        
        doc.fillColor('#64748B').text('Place of Supply', 375, 113);
        doc.fillColor('#1E293B').text('Maharashtra (27)', 480, 113, { width: 75, align: 'right' });

        // Bill To & Scan card
        doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(30, 155, 535, 80, 10).stroke();

        // Bill To Left
        doc.fillColor('#6366F1').fontSize(8).font('Helvetica-Bold').text('BILL TO', 45, 163);
        doc.fillColor('#1E293B').fontSize(11).font('Helvetica-Bold').text(sale.customerName || 'Walk-in Customer', 45, 175);
        doc.fillColor('#475569').fontSize(8).font('Helvetica').text(`Phone: ${sale.customerPhone || 'N/A'}`, 45, 190);
        doc.text(`Email: ${sale.customerEmail || 'N/A'}`, 45, 202);
        doc.text('Address: Pune, Maharashtra, India', 45, 214);

        // Divider
        doc.strokeColor('#E2E8F0').lineWidth(0.5).moveTo(360, 155).lineTo(360, 235).stroke();

        // Scan to Verify Right
        doc.fillColor('#6366F1').fontSize(8).font('Helvetica-Bold').text('SCAN TO VERIFY', 375, 163);
        doc.fillColor('#64748B').fontSize(7).font('Helvetica').text('Scan this QR code to verify this invoice on our platform.', 375, 175, { width: 110 });
        doc.image(verifyQrBuffer, 495, 163, { width: 60, height: 60 });

        // Items Table
        doc.rect(30, 245, 535, 18).fill('#F8FAFC');
        doc.fillColor('#475569').fontSize(8).font('Helvetica-Bold');
        doc.text('#', 35, 250, { width: 15, align: 'center' });
        doc.text('IMEI / Serial', 55, 250);
        doc.text('Item Description', 165, 250);
        doc.text('Qty', 335, 250, { width: 20, align: 'center' });
        doc.text('Unit Price', 360, 250, { width: 60, align: 'right' });
        doc.text('Discount', 425, 250, { width: 45, align: 'right' });
        doc.text('Tax (GST)', 475, 250, { width: 40, align: 'center' });
        doc.text('Amount', 520, 250, { width: 40, align: 'right' });

        let rowY = 263;
        sale.items.forEach((item, idx) => {
          if (idx % 2 === 1) {
            doc.rect(30, rowY, 535, 22).fill('#FAFAFA');
          }
          doc.fillColor('#1E293B').fontSize(8).font('Helvetica');
          doc.text(idx + 1, 35, rowY + 6, { width: 15, align: 'center' });
          doc.font('Courier').fontSize(7.5).fillColor('#475569').text(item.imei || '-', 55, rowY + 6);
          doc.font('Helvetica').fontSize(8).fillColor('#1E293B').text(`${item.brand || ''} ${item.model || 'Product'}`, 165, rowY + 6);
          doc.text('1', 335, rowY + 6, { width: 20, align: 'center' });
          doc.text(`Rs.${(item.sellingPrice || 0).toFixed(2)}`, 360, rowY + 6, { width: 60, align: 'right' });
          doc.text('Rs.0.00', 425, rowY + 6, { width: 45, align: 'right' });
          doc.text('18%', 475, rowY + 6, { width: 40, align: 'center' });
          doc.text(`Rs.${(item.sellingPrice || 0).toFixed(2)}`, 520, rowY + 6, { width: 40, align: 'right' });
          
          doc.strokeColor('#F1F5F9').lineWidth(0.5).moveTo(30, rowY + 22).lineTo(565, rowY + 22).stroke();
          rowY += 22;
        });

        // Bottom Details
        let bottomY = Math.max(rowY + 15, 380);

        // Left details
        doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(30, bottomY, 240, 40, 8).stroke();
        doc.fillColor('#64748B').fontSize(7).font('Helvetica-Bold').text('📝 NOTES', 40, bottomY + 6);
        doc.fontSize(6.5).font('Helvetica').text('Thank you for your business. Goods once sold will not be taken back. Warranty as per manufacturer policy.', 40, bottomY + 15, { width: 220 });

        doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(30, bottomY + 50, 240, 65, 8).stroke();
        doc.fillColor('#10B981').fontSize(7).font('Helvetica-Bold').text('🟢 PAYMENT QR', 40, bottomY + 56);
        doc.fillColor('#64748B').fontSize(6.5).font('Helvetica').text(`Scan to pay using UPI\nUPI ID: ${upiId}`, 40, bottomY + 67);
        doc.image(paymentQrBuffer, 205, bottomY + 53, { width: 58, height: 58 });

        doc.fillColor('#4338CA').fontSize(11).font('Helvetica-BoldOblique').text(businessName, 40, bottomY + 135);

        doc.strokeColor('#E2E8F0').lineWidth(0.5).moveTo(40, bottomY + 148).lineTo(180, bottomY + 148).stroke();
        doc.fillColor('#94A3B8').fontSize(7).font('Helvetica-Bold').text('AUTHORIZED SIGNATURE', 40, bottomY + 152);

        // Right details: calculations
        doc.strokeColor('#E2E8F0').lineWidth(0.8).roundedRect(290, bottomY, 275, 145, 10).stroke();
        
        let calcY = bottomY + 10;
        doc.fillColor('#64748B').fontSize(8).font('Helvetica').text('Subtotal', 305, calcY);
        doc.fillColor('#1E293B').text(`Rs.${subtotal.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 14;
        doc.fillColor('#64748B').text('Discount', 305, calcY);
        doc.fillColor('#EF4444').text(`-Rs.${discount.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 14;
        doc.fillColor('#64748B').text('Taxable Amount', 305, calcY);
        doc.fillColor('#1E293B').text(`Rs.${taxableAmount.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 14;
        doc.fillColor('#64748B').text('CGST (9%)', 305, calcY);
        doc.fillColor('#1E293B').text(`Rs.${cgst.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 14;
        doc.fillColor('#64748B').text('SGST (9%)', 305, calcY);
        doc.fillColor('#1E293B').text(`Rs.${sgst.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 14;
        doc.strokeColor('#E2E8F0').lineWidth(0.5).moveTo(300, calcY).lineTo(555, calcY).stroke();
        
        calcY += 6;
        doc.fillColor('#6366F1').fontSize(10).font('Helvetica-Bold').text('Grand Total', 305, calcY);
        doc.text(`Rs.${grandTotal.toFixed(2)}`, 450, calcY, { width: 100, align: 'right' });
        
        calcY += 16;
        doc.fillColor('#94A3B8').fontSize(6).font('Helvetica-Bold').text('AMOUNT IN WORDS', 305, calcY);
        doc.fillColor('#64748B').fontSize(6.5).font('Helvetica-Oblique').text(numberToWords(grandTotal), 305, calcY + 8, { width: 245 });

        // Footer Note
        doc.fontSize(7).font('Helvetica').fillColor('#94A3B8').text('This is a computer generated invoice and does not require a physical signature.', 30, 755, { align: 'center', width: 535 });
        doc.end();
      }
    } catch (err) {
      reject(err);
    }
  });
};
