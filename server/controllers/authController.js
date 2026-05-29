const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Department = require('../models/Department');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

// Maps role → department type for auto-assignment
const ROLE_TO_DEPT_TYPE = {
  // Level 1
  medical:           'medical',
  sports_officer:    'sports',
  administration:    'administration',
  placement:         'placement',
  lucs:              'lucs',
  library_staff:     'library_staff',
  hostel:            'hostel',
  hod:               'hod',
  // Level 2
  library_librarian: 'library_librarian',
  nad_cell:          'nad_cell',
  store:             'store',
  // Level 3
  accounts:          'accounts',
};

// Demo seed data — userId is also the default password
const DEMO_USERS = {
  student:           { name: 'Demo Student',            email: 'student@university.edu',          userId: '21CS001' },
  admin:             { name: 'Demo Admin',               email: 'admin@university.edu',            userId: 'EMP001'  },
  // Level 1
  medical:           { name: 'Demo Medical Officer',     email: 'medical@university.edu',          userId: 'EMP002'  },
  sports_officer:    { name: 'Demo Sports Officer',      email: 'sports@university.edu',           userId: 'EMP003'  },
  administration:    { name: 'Demo Administration',      email: 'administration@university.edu',   userId: 'EMP004'  },
  placement:         { name: 'Demo Placement Officer',   email: 'placement@university.edu',        userId: 'EMP005'  },
  lucs:              { name: 'Demo LUCS Officer',        email: 'lucs@university.edu',             userId: 'EMP007'  },
  library_staff:     { name: 'Demo Library Staff',       email: 'librarystaff@university.edu',     userId: 'EMP008'  },
  hostel:            { name: 'Demo Hostel Warden',       email: 'hostel@university.edu',           userId: 'EMP009'  },
  hod:               { name: 'Demo Head of Department',  email: 'hod@university.edu',              userId: 'EMP011'  },
  // Level 2
  library_librarian: { name: 'Demo Library Librarian',   email: 'librarian@university.edu',        userId: 'EMP010'  },
  nad_cell:          { name: 'Demo NAD Cell Officer',    email: 'nadcell@university.edu',          userId: 'EMP012'  },
  store:             { name: 'Demo Store Keeper',        email: 'store@university.edu',            userId: 'EMP013'  },
  // Level 3
  accounts:          { name: 'Demo Accounts Officer',    email: 'accounts@university.edu',         userId: 'EMP014'  },
};

// @desc    Login with role + userId + password (userId is default password)
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { role, userId, password } = req.body;

  if (!role || !userId || !password) {
    return res.status(400).json({
      success: false,
      message: 'Role, User ID and password are required',
    });
  }

  // Find user by userId (case-insensitive)
  const user = await User.findOne({
    userId: { $regex: new RegExp(`^${userId.trim()}$`, 'i') },
  }).select('+password');

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid User ID or password' });
  }

  // Role must match
  if (user.role !== role) {
    return res.status(403).json({
      success: false,
      message: `This ID is registered as '${user.role}', not '${role}'`,
    });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account has been deactivated' });
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid User ID or password' });
  }

  // Auto-assign department staff to their department on first login
  const deptType = ROLE_TO_DEPT_TYPE[role];
  if (deptType && !user.departmentInfo?.departmentId) {
    const dept = await Department.findOne({ type: deptType, isActive: true });
    if (dept) {
      user.departmentInfo = { departmentId: dept._id, designation: user.name };
      if (!dept.assignedStaff.map(String).includes(String(user._id))) {
        dept.assignedStaff.push(user._id);
        await dept.save();
      }
    }
  }

  user.lastLogin = new Date();
  // Don't re-hash password on this save
  user.password = undefined; // detach from save cycle
  await User.findByIdAndUpdate(user._id, {
    lastLogin: user.lastLogin,
    departmentInfo: user.departmentInfo,
  });

  const populated = await User.findById(user._id)
    .populate('departmentInfo.departmentId', 'name type _id');

  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: {
      id: populated._id,
      name: populated.name,
      email: populated.email,
      userId: populated.userId,
      avatar: populated.avatar || '',
      role: populated.role,
      studentInfo: populated.studentInfo,
      departmentInfo: populated.departmentInfo,
    },
  });
};

// @desc    Seed demo users (call once from admin panel or on first boot)
// @route   POST /api/auth/seed-demo-users
// @access  Public (dev only — protect in production)
const seedDemoUsers = async (req, res) => {
  const created = [];
  for (const [role, data] of Object.entries(DEMO_USERS)) {
    const exists = await User.findOne({ userId: data.userId });
    if (!exists) {
      const u = await User.create({
        name: data.name,
        email: data.email,
        userId: data.userId,
        password: data.userId, // default password = userId
        role,
        isVerified: true,
        isActive: true,
        studentInfo: role === 'student' ? {
          rollNumber: data.userId,
          branch: 'Computer Science',
          semester: 7,
          batch: '2021-2025',
        } : undefined,
      });
      created.push({ role, userId: data.userId });
    }
  }
  res.status(201).json({
    success: true,
    message: `${created.length} demo users seeded (password = userId for each)`,
    users: created,
  });
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('-__v')
    .populate('departmentInfo.departmentId', 'name type');
  res.status(200).json({ success: true, user });
};

// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
const logout = (req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

module.exports = { login, seedDemoUsers, getMe, logout };
