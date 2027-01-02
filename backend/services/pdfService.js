import PDFDocument from 'pdfkit';

function pipePdf(res, filename, drawFn) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  doc.pipe(res); drawFn(doc); doc.end();
}
export function streamFeeReceiptPdf(res, { payment, student, feeRecord, settings }) {
  pipePdf(res, `${payment.receiptNumber || 'receipt'}.pdf`, (doc) => {
    doc.rect(0, 0, doc.page.width, 100).fill('#101010');
    doc.fillColor('#D4AF37').fontSize(10).text('OFFICIAL FEE RECEIPT', 48, 28, { characterSpacing: 2 });
    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text(settings?.academyName || 'SEUNG TAEKWONDO ACADEMY', 48, 44);
    doc.fillColor('#D1D5DB').fontSize(10).font('Helvetica').text(settings?.location || 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India', 48, 72);
    doc.rect(0, 100, doc.page.width, 4).fill('#C62828');
    doc.fillColor('#101010').fontSize(12).font('Helvetica-Bold').text(`Receipt No: ${payment.receiptNumber || 'N/A'}`, 48, 130);
    doc.font('Helvetica').fontSize(10).text(`Date: ${new Date(payment.paymentDate).toLocaleDateString('en-IN')}`, 400, 130, { align: 'right' });
    let y = 175;
    [['Student Name', student?.personalDetails?.fullName], ['Attendance No', student?.serialNumber ? `#${student.serialNumber}` : '—'], ['Fee Month', feeRecord?.feeMonth], ['Payment Method', String(payment.paymentMethod || '').toUpperCase()], ['Transaction Ref', payment.transactionReference || payment.gatewayPaymentId || 'Cash']].forEach(([l, v]) => {
      doc.fillColor('#6B7280').fontSize(10).text(l, 48, y); doc.fillColor('#101010').font('Helvetica-Bold').text(String(v || '—'), 210, y); doc.font('Helvetica'); y += 22;
    });
    doc.rect(48, y + 10, doc.page.width - 96, 80).fill('#F5F5F5');
    doc.fillColor('#C62828').font('Helvetica-Bold').fontSize(14).text(`Amount Paid: ₹${Number(payment.amount || 0).toFixed(2)}`, 64, y + 32);
    doc.fillColor('#374151').font('Helvetica').fontSize(10).text(`Remaining Due: ₹${Number(feeRecord?.amountDue || 0).toFixed(2)}`, 64, y + 58);
  });
}
export function streamCertificatePdf(res, { certificate, student, settings }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${certificate.certificateNumber || 'certificate'}.pdf`);
  const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
  doc.pipe(res);
  const w = doc.page.width, h = doc.page.height;
  doc.rect(18, 18, w - 36, h - 36).lineWidth(4).strokeColor('#101010').stroke();
  doc.rect(28, 28, w - 56, h - 56).lineWidth(1.5).strokeColor('#D4AF37').stroke();
  doc.fillColor('#C62828').fontSize(11).font('Helvetica-Bold').text('CERTIFICATE RECORD', 0, 74, { align: 'center', characterSpacing: 3 });
  doc.fillColor('#101010').fontSize(30).text(settings?.academyName || 'SEUNG TAEKWONDO ACADEMY', 0, 100, { align: 'center' });
  doc.fillColor('#374151').fontSize(14).font('Helvetica').text('This is to certify that', 0, 198, { align: 'center' });
  doc.fillColor('#101010').fontSize(34).font('Helvetica-Bold').text(student?.personalDetails?.fullName || 'Student', 0, 226, { align: 'center' });
  doc.fillColor('#C62828').fontSize(22).text(certificate.certificateTitle, 80, 320, { align: 'center', width: w - 160 });
  doc.fillColor('#101010').fontSize(10).text(`Certificate No: ${certificate.certificateNumber}`, 70, h - 108);
  doc.end();
}
export function streamTableReportPdf(res, { title, columns, rows, filename = 'report.pdf' }) {
  pipePdf(res, filename, (doc) => {
    doc.rect(0, 0, doc.page.width, 72).fill('#101010');
    doc.fillColor('#D4AF37').fontSize(9).font('Helvetica-Bold').text('SEUNG TAEKWONDO ACADEMY', 48, 20);
    doc.fillColor('#FFFFFF').fontSize(18).text(title, 48, 36);
    doc.rect(0, 72, doc.page.width, 3).fill('#C62828');
    const usableW = doc.page.width - 96, colW = usableW / Math.max(columns.length, 1);
    let y = 104;
    doc.fillColor('#101010').font('Helvetica-Bold').fontSize(8);
    columns.forEach((col, i) => doc.text(col.label, 52 + i * colW, y, { width: colW - 8 }));
    y += 20; doc.font('Helvetica').fontSize(8);
    for (const row of rows) {
      if (y > doc.page.height - 60) { doc.addPage(); y = 48; }
      columns.forEach((col, i) => doc.text(String((typeof col.accessor === 'function' ? col.accessor(row) : row[col.key]) ?? '—'), 52 + i * colW, y, { width: colW - 8, ellipsis: true }));
      y += 16;
    }
  });
}

export function streamCompetitionRegistrationPdf(res, { competition, registration, student, settings }) {
  const filename = `registration-${student?.serialNumber ? `att-${student.serialNumber}` : 'student'}.pdf`;
  pipePdf(res, filename, (doc) => {
    doc.rect(0, 0, doc.page.width, 96).fill('#101010');
    doc.fillColor('#D4AF37').fontSize(10).font('Helvetica-Bold').text('COMPETITION REGISTRATION FORM', 48, 24, { characterSpacing: 2 });
    doc.fillColor('#FFFFFF').fontSize(21).text(settings?.academyName || 'SEUNG TAEKWONDO ACADEMY', 48, 42);
    doc.fillColor('#D1D5DB').fontSize(9).font('Helvetica').text(settings?.location || 'Chullimanoor, Nedumangad, Trivandrum, Kerala, India', 48, 70);
    doc.rect(0, 96, doc.page.width, 4).fill('#C62828');

    doc.fillColor('#C62828').fontSize(14).font('Helvetica-Bold').text(competition.name, 48, 118);
    doc.fillColor('#4B5563').fontSize(10).font('Helvetica').text(
      `Event Date: ${new Date(competition.date).toLocaleDateString('en-IN')}   |   Venue: ${competition.location || 'TBD'}   |   Status: ${String(registration.status || 'submitted').toUpperCase()}`,
      48,
      138
    );

    const p = student?.personalDetails || {};
    const aadhaar = String(p.aadhaarNumber || '').replace(/\D/g, '');
    const maskedAadhaar = aadhaar.length === 12 ? `XXXX-XXXX-${aadhaar.slice(8)}` : '—';
    let y = 172;
    const rows = [
      ['Attendance / Sl No', student?.serialNumber ? `#${student.serialNumber}` : '—'],
      ['Student Name', p.fullName || '—'],
      ['Date of Birth', p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString('en-IN') : '—'],
      ['Gender', p.gender || '—'],
      ['Current Belt', student?.currentBeltId?.name || '—'],
      ['Blood Group', p.bloodGroup || '—'],
      ['Aadhaar (masked)', maskedAadhaar],
      ['Phone / WhatsApp', `${p.contactNumber || '—'} / ${p.whatsappNumber || '—'}`],
      ['Address', [p.address, p.city, p.state, p.pinCode].filter(Boolean).join(', ') || '—'],
      ['Guardian', `${student?.guardianDetails?.name || '—'} (${student?.guardianDetails?.contactNumber || '—'})`],
      ['---', '---'],
      ['Competition Category', registration.category || '—'],
      ['Age Group', registration.ageGroup || '—'],
      ['Weight / Division', `${registration.weightKg ?? p.weightKg ?? '—'} kg  ${registration.weightCategory ? `(${registration.weightCategory})` : ''}`],
      ['Notes / Remarks', registration.notes || '—'],
      ['Submitted At', new Date(registration.submittedAt || Date.now()).toLocaleString('en-IN')],
      ['Uploaded Form', registration.submittedFormName || (registration.submittedFormUrl ? 'Attached' : 'None')],
    ];

    for (const [label, value] of rows) {
      if (label === '---') { y += 6; doc.moveTo(48, y).lineTo(doc.page.width - 48, y).strokeColor('#E5E7EB').stroke(); y += 12; continue; }
      doc.fillColor('#6B7280').font('Helvetica').fontSize(9.5).text(label, 48, y, { width: 155 });
      doc.fillColor('#101010').font('Helvetica-Bold').fontSize(9.5).text(String(value), 210, y, { width: doc.page.width - 258 });
      y += 20;
    }

    doc.moveTo(48, doc.page.height - 96).lineTo(220, doc.page.height - 96).strokeColor('#101010').stroke();
    doc.fillColor('#4B5563').font('Helvetica').fontSize(9).text('Student / Parent Signature', 48, doc.page.height - 88);
    doc.moveTo(doc.page.width - 220, doc.page.height - 96).lineTo(doc.page.width - 48, doc.page.height - 96).strokeColor('#101010').stroke();
    doc.text('Coach / Academy Signature', doc.page.width - 220, doc.page.height - 88, { width: 172, align: 'right' });
  });
}
