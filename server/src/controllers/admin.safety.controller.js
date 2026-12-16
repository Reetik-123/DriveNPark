import mongoose from 'mongoose';
import {
  getAllComplaintsAdmin,
  getComplaintById,
  addInvestigationNote,
  updateComplaintStatus,
  resolveComplaint,
  rejectComplaint,
  suspendUser,
  reinstateUser,
  reinstateListing,
  getAllAppealsAdmin,
  decideAppeal,
  getModerationAuditLogs,
} from '../services/safety.service.js';
import {
  validateInvestigationNoteInput,
  validateComplaintStatusInput,
  validateResolutionInput,
  validateComplaintRejectionInput,
  validateSuspensionInput,
  validateReinstatementInput,
  validateAppealDecisionInput,
} from '../validators/safety.validator.js';

/**
 * @desc    Get all complaints/incidents with filtering
 * @route   GET /api/admin/complaints
 * @access  Private (ADMIN)
 */
export const getAdminComplaints = async (req, res, next) => {
  try {
    const { status, category, type, page = 1, limit = 10 } = req.query;
    const result = await getAllComplaintsAdmin({ status, category, type }, { page, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get full complaint details
 * @route   GET /api/admin/complaints/:id
 * @access  Private (ADMIN)
 */
export const getAdminComplaintById = async (req, res, next) => {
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
 * @desc    Add an investigation note to a complaint
 * @route   POST /api/admin/complaints/:id/notes
 * @access  Private (ADMIN)
 */
export const addInvestigationNoteHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateInvestigationNoteInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const complaint = await addInvestigationNote(id, req.user, req.body.note);

    return res.status(200).json({
      success: true,
      message: 'Investigation note added successfully.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update complaint status
 * @route   PATCH /api/admin/complaints/:id/status
 * @access  Private (ADMIN)
 */
export const updateComplaintStatusHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateComplaintStatusInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const { status, note } = req.body;
    const complaint = await updateComplaintStatus(id, req.user, status, note);

    return res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}.`,
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Resolve a complaint with official resolution notes
 * @route   PATCH /api/admin/complaints/:id/resolve
 * @access  Private (ADMIN)
 */
export const resolveComplaintHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateResolutionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const complaint = await resolveComplaint(id, req.user, req.body.resolutionNotes);

    return res.status(200).json({
      success: true,
      message: 'Complaint resolved successfully.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a complaint with official rejection reason
 * @route   PATCH /api/admin/complaints/:id/reject
 * @access  Private (ADMIN)
 */
export const rejectComplaintHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateComplaintRejectionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const complaint = await rejectComplaint(id, req.user, req.body.rejectionReason);

    return res.status(200).json({
      success: true,
      message: 'Complaint rejected.',
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Suspend a user account
 * @route   PATCH /api/admin/users/:id/suspend
 * @access  Private (ADMIN)
 */
export const suspendUserHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateSuspensionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const user = await suspendUser(id, req.user, req.body.reason);

    return res.status(200).json({
      success: true,
      message: 'User account has been suspended.',
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reinstate a suspended user account
 * @route   PATCH /api/admin/users/:id/reinstate
 * @access  Private (ADMIN)
 */
export const reinstateUserHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateReinstatementInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const user = await reinstateUser(id, req.user, req.body.reason);

    return res.status(200).json({
      success: true,
      message: 'User account has been reinstated.',
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reinstate a suspended parking listing
 * @route   PATCH /api/admin/listings/:id/reinstate
 * @access  Private (ADMIN)
 */
export const reinstateListingHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateReinstatementInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const listing = await reinstateListing(id, req.user, req.body.reason);

    return res.status(200).json({
      success: true,
      message: 'Parking listing has been reinstated to approved status.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve appeals queue for administrators
 * @route   GET /api/admin/appeals
 * @access  Private (ADMIN)
 */
export const getAdminAppealsHandler = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const result = await getAllAppealsAdmin({ status }, { page, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Decide on a suspension appeal (Approve or Reject, with optional user reinstatement)
 * @route   PATCH /api/admin/appeals/:id/decide
 * @access  Private (ADMIN)
 */
export const decideAppealHandler = async (req, res, next) => {
  try {
    const { isValid, errors } = validateAppealDecisionInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const { id } = req.params;
    const { decision, reason, reinstateUser: shouldReinstate } = req.body;

    const appeal = await decideAppeal(id, req.user, {
      decision,
      reason,
      reinstateUser: shouldReinstate,
    });

    return res.status(200).json({
      success: true,
      message: `Appeal ${appeal.status.toLowerCase()} successfully.`,
      appeal,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retrieve immutable moderation audit history
 * @route   GET /api/admin/moderation/audit-logs
 * @access  Private (ADMIN)
 */
export const getModerationAuditLogsHandler = async (req, res, next) => {
  try {
    const { actionType, moderatorId, targetUserId, targetListingId, page = 1, limit = 20 } = req.query;
    const result = await getModerationAuditLogs(
      { actionType, moderatorId, targetUserId, targetListingId },
      { page, limit }
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

