const express = require('express');
const router = express.Router();
const {
  getStats, getUsers, updateUser, createUser,
  seedDepartments, getMandatoryDocs,
  getAllowedBatches, updateAllowedBatches,
  exportApproved,
} = require('../controllers/adminController');
const { protect, authorise } = require('../middleware/auth');

router.use(protect, authorise('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);
router.post('/seed-departments', seedDepartments);
router.get('/mandatory-docs', getMandatoryDocs);
router.get('/allowed-batches', getAllowedBatches);
router.put('/allowed-batches', updateAllowedBatches);
router.get('/export/approved', exportApproved);

module.exports = router;
