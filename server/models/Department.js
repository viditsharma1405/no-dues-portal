const mongoose = require('mongoose');

const DEPARTMENT_TYPES = [
  'medical',
  'sports',
  'administration',
  'placement',
  'lucs',
  'library_staff',
  'hostel',
  'hod',
  'library_librarian',
  'nad_cell',
  'store',
  'accounts',
];

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      enum: DEPARTMENT_TYPES,
      required: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Level in the clearance hierarchy (1 = independent, 2/3/4 = depends on previous levels)
    level: {
      type: Number,
      default: 1,
    },
    // Departments that must be fully approved before this one becomes reviewable
    dependsOn: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
      },
    ],
    // Documents required from students for this department
    requiredDocuments: [
      {
        label: { type: String, required: true },
        description: { type: String },
        isRequired: { type: Boolean, default: true },
      },
    ],
    // Staff assigned to this department
    assignedStaff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);
module.exports.DEPARTMENT_TYPES = DEPARTMENT_TYPES;
