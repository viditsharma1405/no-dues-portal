const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorise } = require('../middleware/auth');

// @desc    Update own profile (student info)
// @route   PATCH /api/users/profile
// @access  Private
router.patch('/profile', protect, async (req, res) => {
  const { name, studentInfo } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name;
  if (studentInfo && user.role === 'student') {
    user.studentInfo = { ...user.studentInfo?.toObject(), ...studentInfo };
  }

  await user.save();
  res.status(200).json({ success: true, user });
});

module.exports = router;
