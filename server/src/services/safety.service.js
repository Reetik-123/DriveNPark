import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import Appeal from '../models/Appeal.js';
import ModerationAudit from '../models/ModerationAudit.js';
import User from '../models/User.js';
import ParkingListing from '../models/ParkingListing.js';
import Booking from '../models/Booking.js';
import { cloudinaryService } from './cloudinary.service.js';
import { createAndSendNotification } from './notification.service.js';

/**
 * Submit a complaint or incident report
 *
 * @param {Object} params
 * @param {Object} params.reporter - Authenticated user doc
 * @param {string} [params.type='COMPLAINT'] - COMPLAINT, INCIDENT, DISPUTE
 * @param {string} params.category - Complaint category
 * @param {string} params.title - Short summary
 * @param {string} params.description - Detailed text
 * @param {string} [params.bookingId] - Optional associated booking ID
 * @param {string} [params.targetUserId] - Optional specific target user ID
 * @param {Array<Object>} [params.evidenceFiles=[]] - Uploaded multer file objects
 * @returns {Promise<Complaint>}
 */
export const createComplaint = async ({
  reporter,
  type = 'COMPLAINT',
  category,
  title,
  description,
  bookingId = null,
  targetUserId = null,
  evidenceFiles = [],
}) => {
  let targetListing = null;
  let targetUser = targetUserId || null;

  if (bookingId) {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      const error = new Error('Invalid booking ID format.');
      error.statusCode = 400;
      throw error;
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      const error = new Error('Associated booking not found.');
      error.statusCode = 404;
      throw error;
    }

    // Verify reporter is a participant in this booking
    const reporterIdStr = reporter._id.toString();
    const isFinder = booking.finder.toString() === reporterIdStr;
    const isProvider = booking.provider.toString() === reporterIdStr;

    if (!isFinder && !isProvider && reporter.role !== 'ADMIN') {
      const error = new Error('Access denied: You are not a participant in this booking.');
      error.statusCode = 403;
      throw error;
    }

    targetListing = booking.listing;
    if (!targetUser) {
      targetUser = isFinder ? booking.provider : booking.finder;
    }
  }

  // Upload private evidence files if provided
  const evidenceRecords = [];
  if (Array.isArray(evidenceFiles) && evidenceFiles.length > 0) {
    for (const file of evidenceFiles) {
      const uploadResult = await cloudinaryService.uploadPrivateEvidence(file.buffer, {
        userId: reporter._id,
        mimeType: file.mimetype,
        originalName: file.safeOriginalName || file.originalname,
      });

      evidenceRecords.push({
        publicId: uploadResult.publicId,
        secureUrl: uploadResult.secureUrl,
        originalName: file.safeOriginalName || file.originalname,
        format: uploadResult.format,
        resourceType: uploadResult.resourceType,
        uploadedAt: new Date(),
      });
    }
  }

  const complaint = new Complaint({
    reporter: reporter._id,
    reporterRole: reporter.role,
    type,
    category,
    title: title.trim(),
    description: description.trim(),
    booking: bookingId || null,
    targetUser,
    targetListing,
    evidence: evidenceRecords,
    status: 'OPEN',
  });

  await complaint.save();

  // Send realtime confirmation notification to reporter
  try {
    await createAndSendNotification({
      recipient: reporter._id,
      type: 'COMPLAINT_SUBMITTED',
      title: `${type === 'INCIDENT' ? 'Incident Report' : 'Complaint'} Submitted 📋`,
      message: `Your ${type.toLowerCase()} report "${complaint.title}" has been received (ID: #${complaint._id.toString().slice(-6)}) and opened for investigation.`,
      data: {
        complaintId: complaint._id,
        type: complaint.type,
        category: complaint.category,
      },
      relatedComplaint: complaint._id,
      relatedBooking: bookingId || null,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return Complaint.findById(complaint._id)
    .populate('reporter', 'name email role')
    .populate('targetUser', 'name email role')
    .populate('targetListing', 'title city address');
};

/**
 * Retrieve a single complaint with authorization check
 */
export const getComplaintById = async (complaintId, user) => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId)
    .populate('reporter', 'name email role')
    .populate('targetUser', 'name email role')
    .populate('targetListing', 'title city address hourlyRate')
    .populate('booking')
    .populate('investigationNotes.admin', 'name email');

  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  // Authorization check: Admin, Reporter, or Target User
  const isReporter = complaint.reporter._id.toString() === user._id.toString();
  const isTarget =
    complaint.targetUser && complaint.targetUser._id.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';

  if (!isAdmin && !isReporter && !isTarget) {
    const error = new Error('Access denied: You do not have permission to view this complaint.');
    error.statusCode = 403;
    throw error;
  }

  return complaint;
};

/**
 * Generate a short-lived signed access URL for private complaint evidence
 */
export const getEvidenceAccessUrl = async (complaintId, evidenceId, user) => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  // Only the reporter or an administrator can access private evidence
  const isReporter = complaint.reporter.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';

  if (!isAdmin && !isReporter) {
    const error = new Error('Access denied: You do not have permission to view this private evidence.');
    error.statusCode = 403;
    throw error;
  }

  const evidence = complaint.evidence.id(evidenceId);
  if (!evidence) {
    const error = new Error('Evidence asset not found in this complaint.');
    error.statusCode = 404;
    throw error;
  }

  const signedUrl = cloudinaryService.generateSignedDocumentUrl(evidence.publicId, {
    resourceType: evidence.resourceType || 'image',
    format: evidence.format || 'jpg',
    expiresInSeconds: 300,
  });

  return {
    signedUrl,
    expiresInSeconds: 300,
    evidenceId: evidence._id,
    originalName: evidence.originalName,
  };
};

/**
 * Retrieve complaints submitted by a specific user
 */
export const getUserComplaints = async (userId, options = {}) => {
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const query = { reporter: userId };
  if (options.type) query.type = options.type;
  if (options.status) query.status = options.status;

  const [complaints, total] = await Promise.all([
    Complaint.find(query)
      .populate('targetListing', 'title city')
      .populate('targetUser', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Complaint.countDocuments(query),
  ]);

  return {
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Retrieve all complaints for administrators with filtering
 */
export const getAllComplaintsAdmin = async (filters = {}, options = {}) => {
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.category) query.category = filters.category;
  if (filters.type) query.type = filters.type;

  const [complaints, total] = await Promise.all([
    Complaint.find(query)
      .populate('reporter', 'name email role')
      .populate('targetUser', 'name email role')
      .populate('targetListing', 'title city address')
      .populate('booking', 'startTime endTime totalPrice status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Complaint.countDocuments(query),
  ]);

  return {
    complaints,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Add an investigation note to a complaint (Admin only)
 */
export const addInvestigationNote = async (complaintId, adminUser, note) => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  complaint.investigationNotes.push({
    admin: adminUser._id,
    note: note.trim(),
    createdAt: new Date(),
  });

  await complaint.save();

  // Log in moderation audit
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'INVESTIGATION_NOTE_ADDED',
    targetComplaint: complaint._id,
    reason: note.trim(),
    metadata: { complaintStatus: complaint.status },
  });

  return Complaint.findById(complaint._id)
    .populate('reporter', 'name email role')
    .populate('investigationNotes.admin', 'name email');
};

/**
 * Update complaint status (Admin only)
 */
export const updateComplaintStatus = async (complaintId, adminUser, status, note = '') => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = complaint.status;
  complaint.status = status;

  if (note && note.trim().length > 0) {
    complaint.investigationNotes.push({
      admin: adminUser._id,
      note: `Status changed to ${status}: ${note.trim()}`,
      createdAt: new Date(),
    });
  }

  await complaint.save();

  // Immutable audit logging
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'COMPLAINT_STATUS_UPDATED',
    targetComplaint: complaint._id,
    reason: note.trim() || `Status updated from ${previousStatus} to ${status}`,
    previousStatus,
    newStatus: status,
  });

  // Notify reporter
  try {
    await createAndSendNotification({
      recipient: complaint.reporter,
      type: 'COMPLAINT_STATUS_UPDATED',
      title: 'Complaint Status Updated',
      message: `Your complaint #${complaint._id.toString().slice(-6)} is now ${status}.${note ? ` Note: "${note}"` : ''}`,
      data: {
        complaintId: complaint._id,
        status,
        note,
      },
      relatedComplaint: complaint._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return complaint;
};

/**
 * Resolve a complaint with official resolution notes (Admin only)
 */
export const resolveComplaint = async (complaintId, adminUser, resolutionNotes) => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = complaint.status;
  complaint.status = 'RESOLVED';
  complaint.resolutionNotes = resolutionNotes.trim();
  complaint.resolvedBy = adminUser._id;
  complaint.resolvedAt = new Date();

  await complaint.save();

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'COMPLAINT_RESOLVED',
    targetComplaint: complaint._id,
    reason: resolutionNotes.trim(),
    previousStatus,
    newStatus: 'RESOLVED',
  });

  // Realtime notification to reporter
  try {
    await createAndSendNotification({
      recipient: complaint.reporter,
      type: 'COMPLAINT_RESOLVED',
      title: 'Complaint Resolved ✅',
      message: `Your complaint #${complaint._id.toString().slice(-6)} has been resolved. Resolution: "${resolutionNotes.trim()}"`,
      data: {
        complaintId: complaint._id,
        resolutionNotes: complaint.resolutionNotes,
      },
      relatedComplaint: complaint._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return complaint;
};

/**
 * Reject a complaint with an official rejection reason (Admin only)
 */
export const rejectComplaint = async (complaintId, adminUser, rejectionReason) => {
  if (!mongoose.Types.ObjectId.isValid(complaintId)) {
    const error = new Error('Invalid complaint ID format.');
    error.statusCode = 400;
    throw error;
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    const error = new Error('Complaint not found.');
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = complaint.status;
  complaint.status = 'REJECTED';
  complaint.rejectionReason = rejectionReason.trim();
  complaint.resolvedBy = adminUser._id;
  complaint.resolvedAt = new Date();

  await complaint.save();

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'COMPLAINT_REJECTED',
    targetComplaint: complaint._id,
    reason: rejectionReason.trim(),
    previousStatus,
    newStatus: 'REJECTED',
  });

  // Realtime notification to reporter
  try {
    await createAndSendNotification({
      recipient: complaint.reporter,
      type: 'COMPLAINT_REJECTED',
      title: 'Complaint Rejected ❌',
      message: `Your complaint #${complaint._id.toString().slice(-6)} was reviewed and rejected. Reason: "${rejectionReason.trim()}"`,
      data: {
        complaintId: complaint._id,
        rejectionReason: complaint.rejectionReason,
      },
      relatedComplaint: complaint._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return complaint;
};

/**
 * Suspend a user account with mandatory reason (Admin only)
 */
export const suspendUser = async (targetUserId, adminUser, reason) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    const error = new Error('Invalid target user ID format.');
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    const error = new Error('Target user not found.');
    error.statusCode = 404;
    throw error;
  }

  if (user.role === 'ADMIN') {
    const error = new Error('Administrative accounts cannot be suspended.');
    error.statusCode = 400;
    throw error;
  }

  const previousStatus = user.isActive ? 'ACTIVE' : 'SUSPENDED';
  user.isActive = false;
  user.suspensionReason = reason.trim();
  user.suspendedAt = new Date();
  user.suspendedBy = adminUser._id;

  await user.save();

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'USER_SUSPENDED',
    targetUser: user._id,
    reason: reason.trim(),
    previousStatus,
    newStatus: 'SUSPENDED',
  });

  // Realtime notification to suspended user
  try {
    await createAndSendNotification({
      recipient: user._id,
      type: 'ACCOUNT_SUSPENDED',
      title: 'Account Suspended ⚠️',
      message: `Your DriveNPark account has been suspended by administration. Reason: "${reason.trim()}". You may submit an appeal.`,
      data: {
        reason: reason.trim(),
        suspendedAt: user.suspendedAt,
      },
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return user;
};

/**
 * Reinstate a suspended user account (Admin only)
 */
export const reinstateUser = async (targetUserId, adminUser, reason) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    const error = new Error('Invalid target user ID format.');
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    const error = new Error('Target user not found.');
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = user.isActive ? 'ACTIVE' : 'SUSPENDED';
  user.isActive = true;
  user.suspensionReason = null;
  user.suspendedAt = null;
  user.suspendedBy = null;

  await user.save();

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'USER_REINSTATED',
    targetUser: user._id,
    reason: reason.trim(),
    previousStatus,
    newStatus: 'ACTIVE',
  });

  // Realtime notification to reinstated user
  try {
    await createAndSendNotification({
      recipient: user._id,
      type: 'ACCOUNT_REINSTATED',
      title: 'Account Reinstated 🎉',
      message: `Your DriveNPark account has been reinstated. Reason: "${reason.trim()}". You now have full access to the platform.`,
      data: {
        reason: reason.trim(),
      },
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return user;
};

/**
 * Reinstate a suspended parking listing (Admin only)
 */
export const reinstateListing = async (listingId, adminUser, reason) => {
  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    const error = new Error('Invalid listing ID format.');
    error.statusCode = 400;
    throw error;
  }

  const listing = await ParkingListing.findById(listingId);
  if (!listing) {
    const error = new Error('Parking listing not found.');
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = listing.status;
  listing.status = 'APPROVED';
  listing.suspensionReason = null;
  listing.suspendedAt = null;
  listing.reviewedBy = adminUser._id;
  listing.reviewedAt = new Date();

  await listing.save();

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: 'LISTING_REINSTATED',
    targetListing: listing._id,
    targetUser: listing.provider,
    reason: reason.trim(),
    previousStatus,
    newStatus: 'APPROVED',
  });

  // Realtime notification to listing owner
  try {
    await createAndSendNotification({
      recipient: listing.provider,
      type: 'LISTING_REINSTATED',
      title: 'Parking Listing Reinstated ✅',
      message: `Your parking listing "${listing.title}" has been reinstated and is active again. Reason: "${reason.trim()}"`,
      data: {
        listingId: listing._id,
        reason: reason.trim(),
      },
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return listing;
};

/**
 * Submit an appeal for a suspended account
 */
export const submitAppeal = async (userId, reason) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found.');
    error.statusCode = 404;
    throw error;
  }

  if (user.isActive) {
    const error = new Error('Only suspended accounts can submit an appeal.');
    error.statusCode = 400;
    throw error;
  }

  // Prevent duplicate pending appeals
  const existingPending = await Appeal.findOne({
    user: userId,
    status: 'PENDING',
  });

  if (existingPending) {
    const error = new Error('You already have a pending appeal under review. Please wait for an administrator decision.');
    error.statusCode = 409;
    throw error;
  }

  const appeal = new Appeal({
    user: userId,
    reason: reason.trim(),
    status: 'PENDING',
  });

  await appeal.save();

  // Notify user
  try {
    await createAndSendNotification({
      recipient: userId,
      type: 'APPEAL_SUBMITTED',
      title: 'Appeal Submitted ⚖️',
      message: 'Your suspension appeal has been submitted to the moderation team for review.',
      data: {
        appealId: appeal._id,
      },
      relatedAppeal: appeal._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return appeal;
};

/**
 * Retrieve appeals submitted by a user
 */
export const getUserAppeals = async (userId) => {
  return Appeal.find({ user: userId })
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 });
};

/**
 * Retrieve all appeals for administrators
 */
export const getAllAppealsAdmin = async (filters = {}, options = {}) => {
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(options.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const query = {};
  if (filters.status) query.status = filters.status;

  const [appeals, total] = await Promise.all([
    Appeal.find(query)
      .populate('user', 'name email role isActive suspensionReason suspendedAt')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Appeal.countDocuments(query),
  ]);

  return {
    appeals,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Decide on an appeal (Admin only)
 */
export const decideAppeal = async (appealId, adminUser, { decision, reason, reinstateUser: shouldReinstate = false }) => {
  if (!mongoose.Types.ObjectId.isValid(appealId)) {
    const error = new Error('Invalid appeal ID format.');
    error.statusCode = 400;
    throw error;
  }

  const appeal = await Appeal.findById(appealId).populate('user');
  if (!appeal) {
    const error = new Error('Appeal not found.');
    error.statusCode = 404;
    throw error;
  }

  if (appeal.status !== 'PENDING') {
    const error = new Error(`This appeal has already been decided (${appeal.status}).`);
    error.statusCode = 400;
    throw error;
  }

  const isApproved = decision === 'APPROVE';
  appeal.status = isApproved ? 'APPROVED' : 'REJECTED';
  appeal.adminDecision = reason.trim();
  appeal.reviewedBy = adminUser._id;
  appeal.reviewedAt = new Date();
  appeal.reinstated = isApproved && Boolean(shouldReinstate);

  await appeal.save();

  // If approved and reinstatement requested, reinstate user
  if (isApproved && shouldReinstate && appeal.user) {
    await reinstateUser(
      appeal.user._id,
      adminUser,
      `Reinstated following appeal approval: ${reason.trim()}`
    );
  }

  // Immutable audit log
  await ModerationAudit.create({
    moderator: adminUser._id,
    actionType: isApproved ? 'APPEAL_APPROVED' : 'APPEAL_REJECTED',
    targetAppeal: appeal._id,
    targetUser: appeal.user ? appeal.user._id : null,
    reason: reason.trim(),
    previousStatus: 'PENDING',
    newStatus: appeal.status,
    metadata: { reinstated: appeal.reinstated },
  });

  // Realtime notification to user
  try {
    await createAndSendNotification({
      recipient: appeal.user._id || appeal.user,
      type: 'APPEAL_DECIDED',
      title: `Appeal ${appeal.status === 'APPROVED' ? 'Approved ✅' : 'Rejected ❌'}`,
      message: `Your suspension appeal has been ${appeal.status.toLowerCase()}. Decision: "${reason.trim()}".${appeal.reinstated ? ' Your account has been reinstated.' : ''}`,
      data: {
        appealId: appeal._id,
        status: appeal.status,
        decision: appeal.adminDecision,
        reinstated: appeal.reinstated,
      },
      relatedAppeal: appeal._id,
    });
  } catch (notifErr) {
    console.error('⚠️ [SafetyService] Non-fatal notification error:', notifErr.message);
  }

  return Appeal.findById(appeal._id)
    .populate('user', 'name email role isActive')
    .populate('reviewedBy', 'name email');
};

/**
 * Retrieve immutable moderation audit history (Admin only)
 */
export const getModerationAuditLogs = async (filters = {}, options = {}) => {
  const page = Math.max(1, parseInt(options.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(options.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = {};
  if (filters.actionType) query.actionType = filters.actionType;
  if (filters.moderatorId && mongoose.Types.ObjectId.isValid(filters.moderatorId)) {
    query.moderator = filters.moderatorId;
  }
  if (filters.targetUserId && mongoose.Types.ObjectId.isValid(filters.targetUserId)) {
    query.targetUser = filters.targetUserId;
  }
  if (filters.targetListingId && mongoose.Types.ObjectId.isValid(filters.targetListingId)) {
    query.targetListing = filters.targetListingId;
  }

  const [logs, total] = await Promise.all([
    ModerationAudit.find(query)
      .populate('moderator', 'name email')
      .populate('targetUser', 'name email')
      .populate('targetListing', 'title city')
      .populate('targetComplaint', 'title category status')
      .populate('targetAppeal', 'status reason')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ModerationAudit.countDocuments(query),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

