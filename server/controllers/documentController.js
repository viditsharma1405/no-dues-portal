const Document = require('../models/Document');
const { cloudinary } = require('../config/cloudinary');

// @desc    Upload a document
// @route   POST /api/documents/upload
// @access  Student
const uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const { label, applicationId } = req.body;

  const document = await Document.create({
    uploadedBy: req.user._id,
    label: label || req.file.originalname,
    fileUrl: req.file.path,
    publicId: req.file.filename,
    fileType: req.file.mimetype,
    fileSize: req.file.size,
    application: applicationId || undefined,
  });

  res.status(201).json({ success: true, document });
};

// @desc    Get all documents uploaded by the student
// @route   GET /api/documents/my
// @access  Student
const getMyDocuments = async (req, res) => {
  const documents = await Document.find({ uploadedBy: req.user._id }).sort('-createdAt');
  res.status(200).json({ success: true, documents });
};

// @desc    Delete a document
// @route   DELETE /api/documents/:id
// @access  Student (own) | Admin
const deleteDocument = async (req, res) => {
  const document = await Document.findById(req.params.id);

  if (!document) {
    return res.status(404).json({ success: false, message: 'Document not found' });
  }

  if (
    req.user.role !== 'admin' &&
    document.uploadedBy.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  // Delete from Cloudinary
  if (document.publicId) {
    await cloudinary.uploader.destroy(document.publicId, { resource_type: 'auto' });
  }

  await document.deleteOne();

  res.status(200).json({ success: true, message: 'Document deleted' });
};

module.exports = { uploadDocument, getMyDocuments, deleteDocument };
