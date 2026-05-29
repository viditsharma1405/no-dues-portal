const User = require('../models/User');
const Application = require('../models/Application');
const Department = require('../models/Department');
const Config = require('../models/Config');
const { STATUS, MANDATORY_DOCS } = require('../models/Application');

// ── Batch config helpers ──────────────────────────────────────────────────────
async function getAllowedYears() {
  const cfg = await Config.findOne({ key: 'allowedPassingYears' });
  if (cfg) return cfg.value;
  const cur = new Date().getFullYear();
  return [cur - 1, cur, cur + 1];
}

// ── Controllers ───────────────────────────────────────────────────────────────

const getStats = async (req, res) => {
  const [
    totalStudents, totalApplications, pendingApplications,
    approvedApplications, rejectedApplications, totalDepartments,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Application.countDocuments(),
    Application.countDocuments({ overallStatus: STATUS.PENDING }),
    Application.countDocuments({ overallStatus: STATUS.APPROVED }),
    Application.countDocuments({ overallStatus: STATUS.REJECTED }),
    Department.countDocuments({ isActive: true }),
  ]);
  res.status(200).json({ success: true, stats: {
    totalStudents, totalApplications, pendingApplications,
    approvedApplications, rejectedApplications, totalDepartments,
  }});
};

const getUsers = async (req, res) => {
  const { role, page = 1, limit = 20 } = req.query;
  const filter = role ? { role } : {};
  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-__v').populate('departmentInfo.departmentId', 'name')
      .sort('-createdAt').skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, users,
    pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
  });
};

const updateUser = async (req, res) => {
  const { role, isActive, studentInfo, departmentInfo } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (role) user.role = role;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (studentInfo) user.studentInfo = { ...user.studentInfo, ...studentInfo };
  if (departmentInfo) user.departmentInfo = { ...user.departmentInfo, ...departmentInfo };
  await user.save();
  res.status(200).json({ success: true, user });
};

const createUser = async (req, res) => {
  const { name, email, userId, role, studentInfo, password } = req.body;
  if (!name || !email || !userId || !role) {
    return res.status(400).json({ success: false, message: 'name, email, userId and role are required' });
  }
  if (await User.findOne({ email: email.toLowerCase().trim() }))
    return res.status(400).json({ success: false, message: 'Email already in use' });
  if (await User.findOne({ userId: userId.trim() }))
    return res.status(400).json({ success: false, message: 'User ID already in use' });

  const user = await User.create({
    name:        name.trim(),
    email:       email.toLowerCase().trim(),
    userId:      userId.trim(),
    password:    password?.trim() || userId.trim(),
    role,
    isActive:    true,
    isVerified:  true,
    studentInfo: role === 'student' ? studentInfo : undefined,
  });

  // Auto-assign department staff to their department
  const ROLE_TO_DEPT_TYPE = {
    medical: 'medical', sports_officer: 'sports', administration: 'administration',
    placement: 'placement', lucs: 'lucs', library_staff: 'library_staff',
    hostel: 'hostel', hod: 'hod', library_librarian: 'library_librarian',
    nad_cell: 'nad_cell', store: 'store', accounts: 'accounts',
  };
  const deptType = ROLE_TO_DEPT_TYPE[role];
  if (deptType) {
    const dept = await Department.findOne({ type: deptType, isActive: true });
    if (dept) {
      await User.findByIdAndUpdate(user._id, {
        departmentInfo: { departmentId: dept._id, designation: name.trim() },
      });
      if (!dept.assignedStaff.map(String).includes(String(user._id))) {
        dept.assignedStaff.push(user._id);
        await dept.save();
      }
    }
  }

  const created = await User.findById(user._id).populate('departmentInfo.departmentId', 'name');
  res.status(201).json({ success: true, user: created });
};

const seedDepartments = async (req, res) => {
  const deptDefs = [
    { name: 'Medical',              type: 'medical',           level: 1, order: 1,  requiredDocuments: [{ label: 'Medical Card', isRequired: false }] },
    { name: 'Sports Department',    type: 'sports',            level: 1, order: 2,  requiredDocuments: [{ label: 'Sports Kit Return Proof', isRequired: false }] },
    { name: 'Administration',       type: 'administration',    level: 1, order: 3,  requiredDocuments: [{ label: 'Admin Clearance Form', isRequired: true }] },
    { name: 'Placement Cell / TPC', type: 'placement',         level: 1, order: 4,  requiredDocuments: [{ label: 'Placement NOC', isRequired: false }] },
    { name: 'LUCS',                 type: 'lucs',              level: 1, order: 5,  requiredDocuments: [{ label: 'LUCS Clearance', isRequired: true }] },
    { name: 'Library Staff',        type: 'library_staff',     level: 1, order: 6,  requiredDocuments: [{ label: 'Library Card', isRequired: true }] },
    { name: 'Hostel Warden',        type: 'hostel',            level: 1, order: 7,  requiredDocuments: [{ label: 'Hostel Allotment Letter', isRequired: false }] },
    { name: 'Head of Department',   type: 'hod',               level: 1, order: 8,  requiredDocuments: [{ label: 'HOD Clearance Form', isRequired: true }] },
    { name: 'Library Librarian',    type: 'library_librarian', level: 2, order: 9,  requiredDocuments: [{ label: 'Library Clearance Certificate', isRequired: true }] },
    { name: 'NAD Cell',             type: 'nad_cell',          level: 2, order: 10, requiredDocuments: [{ label: 'NAD Registration Proof', isRequired: true }] },
    { name: 'Store',                type: 'store',             level: 2, order: 11, requiredDocuments: [{ label: 'Equipment Return Receipt', isRequired: true }] },
    { name: 'Accounts / Finance',   type: 'accounts',          level: 3, order: 12, requiredDocuments: [{ label: 'Fee Clearance Certificate', isRequired: true }] },
  ];
  const upserted = {};
  for (const def of deptDefs) {
    let dept = await Department.findOne({ name: def.name });
    if (!dept) dept = await Department.create({ ...def, dependsOn: [] });
    upserted[def.type] = dept;
  }
  const deps = {
    library_librarian: ['library_staff'],
    nad_cell:          ['hod'],
    store:             ['hostel'],
    accounts:          ['medical','sports','administration','placement','lucs','library_staff','hostel','hod','library_librarian','nad_cell','store'],
  };
  for (const [type, depTypes] of Object.entries(deps)) {
    const depIds = depTypes.map(t => upserted[t]?._id).filter(Boolean);
    await Department.findByIdAndUpdate(upserted[type]._id, { dependsOn: depIds });
  }
  const allDepts = await Department.find({ isActive: true }).sort('order').populate('dependsOn', 'name');
  res.status(201).json({ success: true, message: 'Departments seeded with dependency hierarchy', departments: allDepts });
};

const getMandatoryDocs = async (req, res) => {
  res.status(200).json({ success: true, docs: MANDATORY_DOCS });
};

const getAllowedBatches = async (req, res) => {
  const years = await getAllowedYears();
  res.status(200).json({ success: true, allowedYears: years });
};

const updateAllowedBatches = async (req, res) => {
  const { years } = req.body;
  if (!Array.isArray(years) || years.some((y) => typeof y !== 'number' || y < 2000 || y > 2100)) {
    return res.status(400).json({ success: false, message: 'years must be an array of valid 4-digit numbers' });
  }
  const sorted = [...new Set(years)].sort((a, b) => b - a);
  await Config.findOneAndUpdate(
    { key: 'allowedPassingYears' },
    { value: sorted },
    { upsert: true, new: true }
  );
  res.status(200).json({ success: true, allowedYears: sorted });
};

module.exports = {
  getStats, getUsers, updateUser, createUser,
  seedDepartments, getMandatoryDocs,
  getAllowedBatches, updateAllowedBatches,
  exportApproved,
};

// @desc    Export approved applications as CSV
// @route   GET /api/admin/export/approved?format=csv (default) or format=excel
// @access  Admin
async function exportApproved(req, res) {
  const applications = await Application.find({ isFullyCleared: true, overallStatus: 'approved' })
    .populate('student', 'name email userId studentInfo')
    .populate('departmentClearances.department', 'name')
    .sort('-completedAt');

  // Build CSV rows
  const escape = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/"/g, '""');
    return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str}"` : str;
  };

  const headers = [
    'Application No', 'Student Name', 'Email', 'Enrollment ID',
    'Roll Number', 'Branch', 'Batch', 'Reason',
    'Submitted Date', 'Completed Date',
  ];

  const rows = applications.map((app) => {
    const s = app.student;
    return [
      app.applicationNumber,
      s?.name,
      s?.email,
      s?.userId,
      s?.studentInfo?.rollNumber,
      s?.studentInfo?.branch,
      s?.studentInfo?.batch,
      app.reason,
      app.submittedAt ? new Date(app.submittedAt).toLocaleDateString('en-IN') : '',
      app.completedAt ? new Date(app.completedAt).toLocaleDateString('en-IN') : '',
    ].map(escape).join(',');
  });

  const csv = [headers.join(','), ...rows].join('\r\n');
  const filename = `LNMIIT_NoDues_Approved_${new Date().toISOString().slice(0, 10)}.csv`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}
