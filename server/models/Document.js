const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    label: {
      type: String,
      required: [true, 'Document label is required'],
      trim: true,
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
    },
    publicId: {
      type: String, // Cloudinary public_id for deletion
    },
    fileType: {
      type: String, // pdf, jpg, png
    },
    fileSize: {
      type: Number, // in bytes
    },
    // Which application this document belongs to (optional, can be reused)
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
