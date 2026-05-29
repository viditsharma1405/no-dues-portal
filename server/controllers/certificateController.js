const PDFDocument = require('pdfkit');
const path        = require('path');
const fs          = require('fs');
const Application = require('../models/Application');
const { cloudinary } = require('../config/cloudinary');

const LOGO_PATH = path.join(__dirname, '../../client/public/lnmiit-logo.png');

// ── Drawing helpers ───────────────────────────────────────────────────────────
function hLine(doc, y, x1, x2, color = '#000000', lw = 0.5) {
  doc.save().strokeColor(color).lineWidth(lw).moveTo(x1, y).lineTo(x2, y).stroke().restore();
}
function fillRect(doc, x, y, w, h, color) {
  doc.save().rect(x, y, w, h).fill(color).restore();
}
function cellBorder(doc, x, y, w, h) {
  doc.save().lineWidth(0.5).rect(x, y, w, h).stroke('#000000').restore();
}
function truncate(text, max) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

// ── Core PDF builder — returns a Buffer ───────────────────────────────────────
async function buildPdfBuffer(application) {
  const doc = new PDFDocument({ size: 'A4', margin: 0,
    info: { Title: 'Student No Dues Certificate', Author: 'LNMIIT' } });

  const buffers = [];
  doc.on('data', (c) => buffers.push(c));

  await new Promise((resolve) => {
    doc.on('end', resolve);

    const student  = application.student;
    const pageW    = 595.28;
    const pageH    = 841.89;
    const mL       = 40;
    const mR       = 40;
    const cW       = pageW - mL - mR;   // content width = 515.28

    // Right border
    doc.save().strokeColor('#000').lineWidth(3)
      .moveTo(pageW - 8, 0).lineTo(pageW - 8, pageH).stroke().restore();

    // Logo
    if (fs.existsSync(LOGO_PATH)) {
      doc.image(LOGO_PATH, pageW / 2 - 55, 24, { width: 110 });
    }

    // Date (top right)
    const dateStr = new Date(application.completedAt || Date.now())
      .toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    doc.font('Helvetica').fontSize(10)
      .text(`Date:  ${dateStr}`, pageW - mR - 140, 72, { width: 140, align: 'right' });

    // Title
    doc.font('Helvetica-Bold').fontSize(14)
      .text('STUDENT "NO DUES"', mL, 100, { width: cW, align: 'center', underline: true });

    // Certification line
    const certY = 126;
    doc.font('Helvetica').fontSize(9.5)
      .text('This is to certify that there is nothing outstanding against Mr. /Ms.', mL, certY);

    const nameX = mL + 282; const nameW = 150;
    doc.font('Helvetica-Bold').fontSize(9.5).text(student.name || '', nameX, certY, { width: nameW });
    hLine(doc, certY + 13, nameX, nameX + nameW);

    doc.font('Helvetica').fontSize(9.5).text('Roll No.', nameX + nameW + 4, certY);
    const rollX = nameX + nameW + 42; const rollW = 72;
    doc.font('Helvetica-Bold').fontSize(9.5)
      .text(student.studentInfo?.rollNumber || '', rollX, certY, { width: rollW });
    hLine(doc, certY + 13, rollX, rollX + rollW);

    // Branch
    const branchY = certY + 20;
    doc.font('Helvetica').fontSize(9.5).text('Branch:', mL, branchY);
    const branchX = mL + 40; const branchW = 200;
    doc.font('Helvetica-Bold').fontSize(9.5)
      .text(student.studentInfo?.branch || '', branchX, branchY, { width: branchW });
    hLine(doc, branchY + 13, branchX, branchX + branchW);

    // ── Department table ──
    const tTop = branchY + 26;
    const cols = [
      { x: mL,        w: 155, label: 'Department'          },
      { x: mL + 155,  w: 140, label: 'Dues if any/ No Dues'},
      { x: mL + 295,  w: 135, label: 'Signature of HOS'    },
      { x: mL + 430,  w: cW - 430, label: 'Remarks'        },
    ];
    const rowH = 26;

    // Header
    fillRect(doc, mL, tTop, cW, rowH, '#f0f0f0');
    cellBorder(doc, mL, tTop, cW, rowH);
    cols.forEach((col, i) => {
      if (i > 0) {
        doc.save().strokeColor('#000').lineWidth(0.5)
          .moveTo(col.x, tTop).lineTo(col.x, tTop + rowH).stroke().restore();
      }
      doc.font('Helvetica-Bold').fontSize(9)
        .text(col.label, col.x + 4, tTop + 9, { width: col.w - 8 });
    });

    // Rows
    const clearances = application.departmentClearances.filter(dc => dc.department?.name);
    clearances.forEach((dc, idx) => {
      const rowY = tTop + rowH + idx * rowH;
      cellBorder(doc, mL, rowY, cW, rowH);
      cols.forEach((col, ci) => {
        if (ci > 0) {
          doc.save().strokeColor('#000').lineWidth(0.5)
            .moveTo(col.x, rowY).lineTo(col.x, rowY + rowH).stroke().restore();
        }
      });
      doc.font('Helvetica').fontSize(9)
        .text(truncate(dc.department.name, 22), cols[0].x + 4, rowY + 9, { width: cols[0].w - 8 });
      doc.font('Helvetica').fontSize(9)
        .text('No Dues', cols[1].x + 4, rowY + 9, { width: cols[1].w - 8 });
      if (dc.remarks) {
        doc.font('Helvetica').fontSize(8)
          .text(truncate(dc.remarks, 28), cols[3].x + 4, rowY + 9, { width: cols[3].w - 8 });
      }
    });

    const tBottom = tTop + rowH + clearances.length * rowH;

    // Registrar dashes
    const regY = tBottom + 30;
    doc.font('Helvetica').fontSize(9)
      .text('--------------------', pageW - mR - 120, regY, { width: 120, align: 'right' });
    doc.font('Helvetica').fontSize(9)
      .text("(Registrar's Office)", pageW - mR - 120, regY + 13, { width: 120, align: 'right' });

    // ── Student fill section ──
    const fillY = regY + 36;
    doc.font('Helvetica-Bold').fontSize(10)
      .text('To be filled by the Student', mL, fillY, { width: cW, align: 'center', underline: true });

    const gap = 19;
    let y = fillY + 22;

    doc.font('Helvetica-Bold').fontSize(9)
      .text('\u2756  Bank details for Caution Money Refund: ', mL, y, { continued: true });
    doc.font('Helvetica').fontSize(9)
      .text('Name of Account Holder \u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026');
    y += gap;

    doc.font('Helvetica').fontSize(9)
      .text('Bank Account No\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026 Name of Bank\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026', mL, y);
    y += gap;

    doc.font('Helvetica').fontSize(9)
      .text('Branch\u2026\u2026\u2026\u2026\u2026\u2026\u2026.City\u2026\u2026\u2026\u2026\u2026\u2026.., IFSC Code\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026...... (Please attach photo ', mL, y, { continued: true });
    doc.font('Helvetica-Bold').fontSize(9).text('copy of a Cheque)');
    y += gap + 4;

    doc.font('Helvetica-Bold').fontSize(9).text('\u2756  ', mL, y, { continued: true });
    doc.font('Helvetica').fontSize(9)
      .text("I wish to donate Rs.______from my caution money refund due, from the Institute, towards Students' Welfare fund of LNMIIT.");
    y += gap;

    doc.font('Helvetica-Bold').fontSize(9).text('\u2756  ', mL, y, { continued: true });
    doc.font('Helvetica').fontSize(9)
      .text('Contact No (Resi.)__________________ Mobile: ______________________ E-mail: ______________________________');
    y += gap;

    doc.font('Helvetica').fontSize(9)
      .text("Father's Name: _________________________________________ Mobile no.: ___________________________________", mL, y);
    y += gap;

    doc.font('Helvetica').fontSize(9)
      .text('Address for correspondence: ___________________________________________________________________________', mL, y);
    y += gap;

    hLine(doc, y + 8, mL, mL + cW, '#000', 0.8);
    y += 26;
    hLine(doc, y + 8, mL, mL + cW, '#000', 0.8);
    y += 30;

    // Bottom row
    const submittedDate = new Date(application.completedAt || Date.now())
      .toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    doc.font('Helvetica-Bold').fontSize(10).text(`Submitted Date:  ${submittedDate}`, mL, y);
    doc.font('Helvetica-Bold').fontSize(10)
      .text('Signature of Student', mL, y, { width: cW, align: 'right' });

    doc.end();
  });

  return Buffer.concat(buffers);
}

// ── Route handlers ────────────────────────────────────────────────────────────

// GET /api/certificates/:applicationId
// Returns JSON with certificateUrl (uploads to Cloudinary for storage)
const generateCertificate = async (req, res) => {
  const application = await Application.findById(req.params.applicationId)
    .populate('student', 'name email studentInfo')
    .populate('departmentClearances.department', 'name type')
    .populate('departmentClearances.reviewedBy', 'name');

  if (!application)
    return res.status(404).json({ success: false, message: 'Application not found' });
  if (!application.isFullyCleared)
    return res.status(400).json({ success: false, message: 'Not fully cleared yet.' });
  if (req.user.role === 'student' && application.student._id.toString() !== req.user._id.toString())
    return res.status(403).json({ success: false, message: 'Not authorised' });

  if (application.certificateUrl && req.query.regenerate !== 'true')
    return res.status(200).json({ success: true, certificateUrl: application.certificateUrl });

  const pdfBuffer = await buildPdfBuffer(application);

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'no_dues_certificates', resource_type: 'raw',
        public_id: `certificate_${application.applicationNumber}`, format: 'pdf' },
      (err, result) => err ? reject(err) : resolve(result)
    );
    stream.end(pdfBuffer);
  });

  application.certificateUrl = uploadResult.secure_url;
  await application.save();
  res.status(200).json({ success: true, certificateUrl: uploadResult.secure_url });
};

// GET /api/certificates/:applicationId/download
// Streams PDF directly — no CORS issues, triggers browser download
const downloadCertificate = async (req, res) => {
  const application = await Application.findById(req.params.applicationId)
    .populate('student', 'name email studentInfo')
    .populate('departmentClearances.department', 'name type')
    .populate('departmentClearances.reviewedBy', 'name');

  if (!application)
    return res.status(404).json({ success: false, message: 'Application not found' });
  if (!application.isFullyCleared)
    return res.status(400).json({ success: false, message: 'Not fully cleared yet.' });
  if (req.user.role === 'student' && application.student._id.toString() !== req.user._id.toString())
    return res.status(403).json({ success: false, message: 'Not authorised' });

  const pdfBuffer = await buildPdfBuffer(application);
  const filename  = `NoDues_${application.applicationNumber}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  res.end(pdfBuffer);
};

module.exports = { generateCertificate, downloadCertificate };
