const express = require('express');
const router  = express.Router();
const { generateCertificate, downloadCertificate } = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');

router.get('/:applicationId/download', protect, downloadCertificate);
router.get('/:applicationId',          protect, generateCertificate);

module.exports = router;
