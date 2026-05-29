const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['student', 'admin', 'hod', 'sports_officer', 'medical', 'store', 'library', 'accounts', 'hostel', 'administration', 'placement', 'lucs', 'library_staff', 'library_librarian', 'nad_cell'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Enrollment ID for students (e.g. 21CS001), Employee ID for staff (e.g. EMP042)
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      unique: true,
      trim: true,
    },
    // Hashed password — userId itself is used as the default password
    password: {
      type: String,
      required: true,
      select: false, // never returned in queries by default
    },
    avatar: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ROLES,
      required: [true, 'Role is required'],
    },
    // Student-specific fields
    studentInfo: {
      rollNumber: { type: String, trim: true },
      branch: { type: String, trim: true },
      semester: { type: Number },
      batch: { type: String },
      enrollmentYear: { type: Number },
    },
    // Department staff fields
    departmentInfo: {
      departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
      designation: { type: String, trim: true },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with stored hash
userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
