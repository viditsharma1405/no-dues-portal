const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  assignStaff,
} = require('../controllers/departmentController');
const { protect, authorise } = require('../middleware/auth');

router.get('/', protect, getDepartments);
router.get('/:id', protect, getDepartment);
router.post('/', protect, authorise('admin'), createDepartment);
router.put('/:id', protect, authorise('admin'), updateDepartment);
router.patch('/:id/assign-staff', protect, authorise('admin'), assignStaff);

module.exports = router;
