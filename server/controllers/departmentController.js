const Department = require('../models/Department');
const User = require('../models/User');

// @desc    Get all departments
// @route   GET /api/departments
// @access  Private
const getDepartments = async (req, res) => {
  const departments = await Department.find({ isActive: true })
    .populate('assignedStaff', 'name email avatar')
    .populate('dependsOn', 'name type level')
    .sort('order');

  res.status(200).json({ success: true, departments });
};

// @desc    Get single department
// @route   GET /api/departments/:id
// @access  Private
const getDepartment = async (req, res) => {
  const department = await Department.findById(req.params.id)
    .populate('assignedStaff', 'name email avatar')
    .populate('dependsOn', 'name type level');

  if (!department) {
    return res.status(404).json({ success: false, message: 'Department not found' });
  }

  res.status(200).json({ success: true, department });
};

// @desc    Create department
// @route   POST /api/departments
// @access  Admin
const createDepartment = async (req, res) => {
  const department = await Department.create(req.body);
  res.status(201).json({ success: true, department });
};

// @desc    Update department
// @route   PUT /api/departments/:id
// @access  Admin
const updateDepartment = async (req, res) => {
  const department = await Department.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!department) {
    return res.status(404).json({ success: false, message: 'Department not found' });
  }

  res.status(200).json({ success: true, department });
};

// @desc    Assign staff to department
// @route   PATCH /api/departments/:id/assign-staff
// @access  Admin
const assignStaff = async (req, res) => {
  const { userId } = req.body;

  const [department, user] = await Promise.all([
    Department.findById(req.params.id),
    User.findById(userId),
  ]);

  if (!department) {
    return res.status(404).json({ success: false, message: 'Department not found' });
  }
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  if (!department.assignedStaff.includes(userId)) {
    department.assignedStaff.push(userId);
    await department.save();
  }

  // Update user's departmentInfo
  user.departmentInfo = { departmentId: department._id, designation: user.departmentInfo?.designation };
  await user.save();

  res.status(200).json({ success: true, department });
};

module.exports = { getDepartments, getDepartment, createDepartment, updateDepartment, assignStaff };
