const express = require('express');
const router = express.Router();
const {
  createApplication,
  uploadCentralDocument,
  getMyApplications,
  getApplication,
  reviewClearance,
  reapply,
  getDepartmentApplications,
  getAllApplications,
} = require('../controllers/applicationController');
const { protect, authorise } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

const DEPT_ROLES = ['medical', 'sports_officer', 'administration', 'placement', 'lucs', 'library_staff', 'hostel', 'hod', 'library_librarian', 'nad_cell', 'store', 'accounts', 'admin'];

// Student routes
router.post('/',        protect, authorise('student'), createApplication);
router.get('/my',       protect, authorise('student'), getMyApplications);
router.post('/:id/documents', protect, authorise('student'), upload.single('file'), uploadCentralDocument);
router.post('/:id/reapply',   protect, authorise('student'), reapply);

// Department staff / admin
router.get('/department/:departmentId', protect, authorise(...DEPT_ROLES), getDepartmentApplications);
router.get('/',  protect, authorise('admin'), getAllApplications);

// Shared
router.get('/:id',  protect, getApplication);
router.patch('/:id/clearance/:departmentId', protect, authorise(...DEPT_ROLES), reviewClearance);

module.exports = router;
