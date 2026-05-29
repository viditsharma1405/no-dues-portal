const mongoose = require('mongoose');

const STATUS = {
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  RESUBMIT: 'resubmit',
};

// Mandatory documents every student must upload centrally
const MANDATORY_DOCS = [
  { key: 'rfid_card',       label: 'RFID',                                      required: true  },
  { key: 'cheque_book',     label: 'Cancelled Cheque / Passbook Photo', required: true  },
  { key: 'offer_letter',    label: 'Offer Letter',                      required: false },
];

// Per-department clearance — no document attachment here anymore
const departmentClearanceSchema = new mongoose.Schema(
  {
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.PENDING,
    },
    // true once all dependency departments are approved — set by application logic
    isUnlocked: {
      type: Boolean,
      default: false,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    remarks:    { type: String, trim: true },
  },
  { _id: true }
);

// Centralised document entry
const centralDocSchema = new mongoose.Schema(
  {
    key:      { type: String, required: true },  // matches MANDATORY_DOCS key
    label:    { type: String, required: true },
    fileUrl:  { type: String, required: true },
    publicId: { type: String },                  // Cloudinary public_id
    fileType: { type: String },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicationNumber: {
      type: String,
      unique: true,
    },
    reason: {
      type: String,
      trim: true,
      default: 'Graduation / Course Completion',
    },
    overallStatus: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.PENDING,
    },
    // Centralised mandatory documents — uploaded once, visible to all departments
    centralDocuments: [centralDocSchema],
    departmentClearances: [departmentClearanceSchema],
    isFullyCleared: {
      type: Boolean,
      default: false,
    },
    certificateUrl: { type: String },
    submittedAt:    { type: Date, default: Date.now },
    completedAt:    { type: Date },
  },
  { timestamps: true }
);

// Auto-generate application number
applicationSchema.pre('save', async function (next) {
  if (!this.applicationNumber) {
    const count = await mongoose.model('Application').countDocuments();
    const year = new Date().getFullYear();
    this.applicationNumber = `ND-${year}-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUS = STATUS;
module.exports.MANDATORY_DOCS = MANDATORY_DOCS;
