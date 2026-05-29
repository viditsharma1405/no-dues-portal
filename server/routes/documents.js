const express = require('express');
const router = express.Router();
const { uploadDocument, getMyDocuments, deleteDocument } = require('../controllers/documentController');
const { protect, authorise } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.post('/upload', protect, authorise('student'), upload.single('file'), uploadDocument);
router.get('/my', protect, authorise('student'), getMyDocuments);
router.delete('/:id', protect, deleteDocument);

module.exports = router;
