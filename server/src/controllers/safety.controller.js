import mongoose from 'mongoose';
import {
  createComplaint,
  getComplaintById,
  getUserComplaints,
  getEvidenceAccessUrl,
  submitAppeal,
  getUserAppeals,
} from '../services/safety.service.js';
import {
  validateComplaintInput,
  validateAppealInput,
} from '../validators/safety.validator.js';

/**
 * @desc    Submit a complaint
 * @route   POST /api/complaints
 * @access  Private (FINDER or PROVIDER)
 */
export const submitComplaintHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateComplaintInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { category, title, description, bookingId, targetUserId, type } = req.body;
    const evidenceFiles = req.files || [];

    const complaint = await createComplaint({
      reporter: req.user,
      type: type || 'COMPLAINT',
      category,
      title,
      description,
      bookingId: bookingId || null,
      targetUserId: targetUserId || null,
      evidenceFiles,
    });

    return res.status(201).json({
      success: true,
      message: `${complaint.type === 'INCIDENT' ? 'Incident report' : 'Complaint'} submitted successfully.`,
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit an incident report (Convenience alias)
 * @route   POST /api/incidents
 * @access  Private (FINDER or PROVIDER)
 */
export const submitIncidentHandler = async (req, res, next) => {
  try {
    req.body.type = 'INCIDENT';
    return submitComplaintHandler(req, res, next);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve complaints submitted by the authenticated user
 * @route   GET /api/complaints/my
 * @access  Private
 */
export const getMyComplaintsHandler = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, type, status } = req.query;
    const result = await getUserComplaints(req.user._id, { page, limit, type, status });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve details of a single complaint
 * @route   GET /api/complaints/:id
 * @access  Private (Reporter, Target User, or Admin)
 */
export const getComplaintByIdHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const complaint = await getComplaintById(id, req.user);

    return res.status(200).json({
      success: true,
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a short-lived signed access URL for private complaint evidence
 * @route   GET /api/complaints/:id/evidence/:evidenceId/access
 * @access  Private (Reporter or Admin only)
 */
export const getEvidenceAccessUrlHandler = async (req, res, next) => {
  try {
    const { id, evidenceId } = req.params;
    const result = await getEvidenceAccessUrl(id, evidenceId, req.user);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit an appeal for account suspension
 * @route   POST /api/appeals
 * @access  Private (Suspended Users only)
 */
export const submitAppealHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateAppealInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { reason } = req.body;
    const appeal = await submitAppeal(req.user._id, reason);

    return res.status(201).json({
      success: true,
      message: 'Suspension appeal submitted successfully.',
      appeal,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve appeals submitted by the authenticated user
 * @route   GET /api/appeals/my
 * @access  Private (Permits Suspended Users)
 */
export const getMyAppealsHandler = async (req, res, next) => {
  try {
    const appeals = await getUserAppeals(req.user._id);

    return res.status(200).json({
      success: true,
      appeals,
    });
  } catch (error) {
    next(error);
  }
};

