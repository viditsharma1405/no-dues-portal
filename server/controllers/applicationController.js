const Application = require('../models/Application');
const Department = require('../models/Department');
const { STATUS, MANDATORY_DOCS } = require('../models/Application');
const { cloudinary } = require('../config/cloudinary');

/**
 * Recomputes isUnlocked for every clearance in an application.
 * A clearance is unlocked when ALL its department's dependsOn departments
 * are already approved in this application.
 * Level-1 departments (no dependsOn) are always unlocked.
 */
async function recomputeUnlocked(application) {
  // Build a map: deptId -> clearance status
  const statusMap = {};
  application.departmentClearances.forEach((dc) => {
    statusMap[dc.department.toString()] = dc.status;
  });

  // Fetch all departments with their dependsOn lists
  const deptIds = application.departmentClearances.map((dc) => dc.department);
  const departments = await Department.find({ _id: { $in: deptIds } }).select('dependsOn');
  const depsMap = {};
  departments.forEach((d) => { depsMap[d._id.toString()] = d.dependsOn.map(String); });

  application.departmentClearances.forEach((dc) => {
    const deptId = dc.department.toString();
    const deps = depsMap[deptId] || [];
    if (deps.length === 0) {
      // Level 1 — always unlocked
      dc.isUnlocked = true;
    } else {
      // Unlocked only when every dependency is approved
      dc.isUnlocked = deps.every((depId) => statusMap[depId] === STATUS.APPROVED);
    }
  });
}

// @desc    Student submits a new no-dues application
// @route   POST /api/applications
// @access  Student
const createApplication = async (req, res) => {
  const { reason } = req.body;

  // Check for any blocking application — active OR already approved
  const existing = await Application.findOne({
    student: req.user._id,
    overallStatus: { $nin: [STATUS.REJECTED] },
  });

  if (existing) {
    if (existing.overallStatus === STATUS.APPROVED || existing.isFullyCleared) {
      return res.status(400).json({
        success: false,
        code: 'ALREADY_APPROVED',
        message: 'Your no dues has already been fully approved. You cannot apply again.',
        applicationId: existing._id,
      });
    }
    return res.status(400).json({
      success: false,
      code: 'APPLICATION_ACTIVE',
      message: 'You already have an active application in progress. Please wait for it to be processed or for a rejection before applying again.',
      applicationId: existing._id,
    });
  }

  const departments = await Department.find({ isActive: true }).sort('order');
  if (departments.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No departments configured. Contact admin.',
    });
  }

  // Level-1 departments (no dependsOn) start unlocked; others start locked
  const departmentClearances = departments.map((dept) => ({
    department: dept._id,
    status: STATUS.PENDING,
    isUnlocked: dept.dependsOn.length === 0,
  }));

  const application = await Application.create({
    student: req.user._id,
    reason: reason || 'Graduation / Course Completion',
    departmentClearances,
    centralDocuments: [],
  });

  await application.populate('departmentClearances.department', 'name type level dependsOn');

  res.status(201).json({ success: true, application });
};

// @desc    Upload / replace a centralised document on an application
// @route   POST /api/applications/:id/documents
// @access  Student
const uploadCentralDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const { key } = req.body;
  const validKeys = MANDATORY_DOCS.map((d) => d.key);
  if (!key || !validKeys.includes(key)) {
    return res.status(400).json({ success: false, message: 'Invalid document key' });
  }

  const application = await Application.findOne({
    _id: req.params.id,
    student: req.user._id,
  });

  if (!application) {
    return res.status(404).json({ success: false, message: 'Application not found' });
  }

  if (application.overallStatus === STATUS.APPROVED) {
    return res.status(400).json({ success: false, message: 'Application already approved' });
  }

  // Delete old Cloudinary file if replacing
  const existing = application.centralDocuments.find((d) => d.key === key);
  if (existing?.publicId) {
    await cloudinary.uploader.destroy(existing.publicId, { resource_type: 'auto' }).catch(() => {});
  }

  const docMeta = MANDATORY_DOCS.find((d) => d.key === key);

  // Remove old entry and push new one
  application.centralDocuments = application.centralDocuments.filter((d) => d.key !== key);
  application.centralDocuments.push({
    key,
    label: docMeta.label,
    fileUrl: req.file.path,
    publicId: req.file.filename,
    fileType: req.file.mimetype,
    uploadedAt: new Date(),
  });

  // If all required docs are uploaded, move pending clearances to under_review
  const requiredKeys = MANDATORY_DOCS.filter((d) => d.required).map((d) => d.key);
  const uploadedKeys = application.centralDocuments.map((d) => d.key);
  const allRequiredUploaded = requiredKeys.every((k) => uploadedKeys.includes(k));

  if (allRequiredUploaded) {
    application.departmentClearances.forEach((dc) => {
      if (dc.status === STATUS.PENDING) dc.status = STATUS.UNDER_REVIEW;
    });
    if (application.overallStatus === STATUS.PENDING) {
      application.overallStatus = STATUS.UNDER_REVIEW;
    }
  }

  await application.save();

  res.status(200).json({
    success: true,
    centralDocuments: application.centralDocuments,
    overallStatus: application.overallStatus,
  });
};

// @desc    Get student's own applications
// @route   GET /api/applications/my
// @access  Student
const getMyApplications = async (req, res) => {
  const applications = await Application.find({ student: req.user._id })
    .populate('departmentClearances.department', 'name type level dependsOn')
    .populate('departmentClearances.reviewedBy', 'name userId')
    .sort('-createdAt');

  res.status(200).json({ success: true, applications });
};

// @desc    Get a single application
// @route   GET /api/applications/:id
// @access  Student (own) | Dept Staff | Admin
const getApplication = async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('student', 'name email userId studentInfo avatar')
    .populate('departmentClearances.department', 'name type level dependsOn')
    .populate('departmentClearances.reviewedBy', 'name userId');

  if (!application) {
    return res.status(404).json({ success: false, message: 'Application not found' });
  }

  if (
    req.user.role === 'student' &&
    application.student._id.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  res.status(200).json({ success: true, application });
};

// @desc    Department staff reviews a clearance
// @route   PATCH /api/applications/:id/clearance/:departmentId
// @access  Dept Staff | Admin
const reviewClearance = async (req, res) => {
  const { status, remarks } = req.body;
  const { id, departmentId } = req.params;

  const validStatuses = [STATUS.APPROVED, STATUS.REJECTED, STATUS.RESUBMIT, STATUS.UNDER_REVIEW];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  if ([STATUS.REJECTED, STATUS.RESUBMIT].includes(status) && !remarks?.trim()) {
    return res.status(400).json({
      success: false,
      message: `Remarks are required when ${status === STATUS.REJECTED ? 'rejecting' : 'putting on hold'}. Please explain the reason.`,
    });
  }

  const application = await Application.findById(id);
  if (!application) {
    return res.status(404).json({ success: false, message: 'Application not found' });
  }

  const clearance = application.departmentClearances.find(
    (dc) => dc.department.toString() === departmentId
  );
  if (!clearance) {
    return res.status(404).json({ success: false, message: 'Department clearance not found' });
  }

  // Enforce dependency: clearance must be unlocked before it can be reviewed
  if (!clearance.isUnlocked) {
    // Re-check in case isUnlocked was never computed (legacy data)
    await recomputeUnlocked(application);
    const rechecked = application.departmentClearances.find(
      (dc) => dc.department.toString() === departmentId
    );
    if (!rechecked.isUnlocked) {
      return res.status(400).json({
        success: false,
        message: 'This department cannot be reviewed yet. All prerequisite departments must be approved first.',
      });
    }
  }

  if (req.user.role !== 'admin') {
    const dept = await Department.findById(departmentId);
    if (!dept || !dept.assignedStaff.map(String).includes(String(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Not assigned to this department' });
    }
  }

  clearance.status = status;
  clearance.remarks = remarks?.trim() || '';
  clearance.reviewedBy = req.user._id;
  clearance.reviewedAt = new Date();

  // After updating this clearance, recompute which downstream departments are now unlocked
  await recomputeUnlocked(application);

  // If a newly-unlocked clearance was pending, move it to under_review
  application.departmentClearances.forEach((dc) => {
    if (dc.isUnlocked && dc.status === STATUS.PENDING) {
      dc.status = STATUS.UNDER_REVIEW;
    }
  });

  // Recalculate overall status
  const statuses = application.departmentClearances.map((dc) => dc.status);
  const allApproved = statuses.every((s) => s === STATUS.APPROVED);
  const hasRejected = statuses.includes(STATUS.REJECTED);
  const hasResubmit = statuses.includes(STATUS.RESUBMIT);

  if (allApproved) {
    application.isFullyCleared = true;
    application.overallStatus = STATUS.APPROVED;
    application.completedAt = new Date();
  } else if (hasRejected) {
    application.overallStatus = STATUS.REJECTED;
  } else if (hasResubmit) {
    application.overallStatus = STATUS.RESUBMIT;
  } else {
    application.overallStatus = STATUS.UNDER_REVIEW;
  }

  await application.save();
  await application.populate('departmentClearances.department', 'name type level dependsOn');
  await application.populate('departmentClearances.reviewedBy', 'name userId');

  res.status(200).json({ success: true, application });
};

// @desc    Student reapplies after rejection — deletes rejected app, creates fresh one
// @route   POST /api/applications/:id/reapply
// @access  Student
const reapply = async (req, res) => {
  const { reason } = req.body;

  const oldApplication = await Application.findOne({
    _id: req.params.id,
    student: req.user._id,
  });

  if (!oldApplication) {
    return res.status(404).json({ success: false, message: 'Application not found' });
  }

  // Only allow reapply on fully rejected applications
  if (oldApplication.overallStatus !== STATUS.REJECTED) {
    return res.status(400).json({
      success: false,
      message: 'You can only reapply for a fully rejected application.',
    });
  }

  // Delete old Cloudinary files from the rejected application
  for (const doc of oldApplication.centralDocuments || []) {
    if (doc.publicId) {
      await cloudinary.uploader.destroy(doc.publicId, { resource_type: 'auto' }).catch(() => {});
    }
  }

  // Delete the old application
  await oldApplication.deleteOne();

  // Create fresh application
  const departments = await Department.find({ isActive: true }).sort('order');
  if (departments.length === 0) {
    return res.status(400).json({ success: false, message: 'No departments configured.' });
  }

  const departmentClearances = departments.map((dept) => ({
    department: dept._id,
    status: STATUS.PENDING,
    isUnlocked: dept.dependsOn.length === 0,
  }));

  const newApplication = await Application.create({
    student: req.user._id,
    reason: reason || oldApplication.reason,
    departmentClearances,
    centralDocuments: [],
  });

  await newApplication.populate('departmentClearances.department', 'name type level dependsOn');

  res.status(201).json({
    success: true,
    message: 'Previous application deleted. New application created.',
    application: newApplication,
  });
};

// @desc    Get all applications for a department
// @route   GET /api/applications/department/:departmentId
// @access  Dept Staff | Admin
const getDepartmentApplications = async (req, res) => {
  const { departmentId } = req.params;
  const { status, page = 1, limit = 20 } = req.query;

  // Always use $elemMatch to avoid key collision when status filter is added
  const elemMatch = status
    ? { department: departmentId, status }
    : { department: departmentId };

  const filter = { departmentClearances: { $elemMatch: elemMatch } };

  const skip = (Number(page) - 1) * Number(limit);
  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('student', 'name email userId studentInfo avatar')
      .populate('departmentClearances.department', 'name type level dependsOn')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit)),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    applications,
    pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
  });
};

// @desc    Admin gets all applications
// @route   GET /api/applications
// @access  Admin
const getAllApplications = async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = status ? { overallStatus: status } : {};
  const skip = (Number(page) - 1) * Number(limit);

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('student', 'name email userId studentInfo')
      .populate('departmentClearances.department', 'name type')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit)),
    Application.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    applications,
    pagination: { total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
  });
};

module.exports = {
  createApplication,
  uploadCentralDocument,
  getMyApplications,
  getApplication,
  reviewClearance,
  reapply,
  getDepartmentApplications,
  getAllApplications,
};
