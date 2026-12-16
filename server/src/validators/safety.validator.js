import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  COMPLAINT_TYPES,
} from '../models/Complaint.js';

export const validateReviewInput = (data = {}) => {
  const errors = [];
  const { bookingId, rating, comment } = data;

  if (!bookingId) {
    errors.push('Booking ID is required to submit a review.');
  } else if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    errors.push('Invalid booking ID format.');
  }

  if (rating === undefined || rating === null) {
    errors.push('Rating is required.');
  } else {
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      errors.push('Rating must be an integer between 1 and 5 stars.');
    }
  }

  if (comment !== undefined && comment !== null && typeof comment === 'string') {
    if (comment.trim().length > 1000) {
      errors.push('Review comment cannot exceed 1000 characters.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateComplaintInput = (data = {}) => {
  const errors = [];
  const { category, title, description, bookingId, targetUserId, type } = data;

  if (type && !COMPLAINT_TYPES.includes(type)) {
    errors.push(`Invalid type. Must be one of: ${COMPLAINT_TYPES.join(', ')}.`);
  }

  if (!category) {
    errors.push('Complaint category is required.');
  } else if (!COMPLAINT_CATEGORIES.includes(category)) {
    errors.push(`Invalid category. Must be one of: ${COMPLAINT_CATEGORIES.join(', ')}.`);
  }

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    errors.push('Title must be at least 3 characters long.');
  } else if (title.trim().length > 150) {
    errors.push('Title cannot exceed 150 characters.');
  }

  if (!description || typeof description !== 'string' || description.trim().length < 10) {
    errors.push('Detailed description must be at least 10 characters long.');
  } else if (description.trim().length > 3000) {
    errors.push('Description cannot exceed 3000 characters.');
  }

  if (bookingId && !mongoose.Types.ObjectId.isValid(bookingId)) {
    errors.push('Invalid booking ID format.');
  }

  if (targetUserId && !mongoose.Types.ObjectId.isValid(targetUserId)) {
    errors.push('Invalid target user ID format.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateInvestigationNoteInput = (data = {}) => {
  const errors = [];
  const { note } = data;

  if (!note || typeof note !== 'string' || note.trim().length < 2) {
    errors.push('Investigation note must be at least 2 characters.');
  } else if (note.trim().length > 1000) {
    errors.push('Investigation note cannot exceed 1000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateComplaintStatusInput = (data = {}) => {
  const errors = [];
  const { status } = data;

  if (!status) {
    errors.push('Complaint status is required.');
  } else if (!COMPLAINT_STATUSES.includes(status)) {
    errors.push(`Invalid status. Must be one of: ${COMPLAINT_STATUSES.join(', ')}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateResolutionInput = (data = {}) => {
  const errors = [];
  const { resolutionNotes } = data;

  if (!resolutionNotes || typeof resolutionNotes !== 'string' || resolutionNotes.trim().length < 3) {
    errors.push('Resolution notes are required and must be at least 3 characters.');
  } else if (resolutionNotes.trim().length > 2000) {
    errors.push('Resolution notes cannot exceed 2000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateComplaintRejectionInput = (data = {}) => {
  const errors = [];
  const { rejectionReason } = data;

  if (!rejectionReason || typeof rejectionReason !== 'string' || rejectionReason.trim().length < 3) {
    errors.push('Rejection reason is required and must be at least 3 characters.');
  } else if (rejectionReason.trim().length > 2000) {
    errors.push('Rejection reason cannot exceed 2000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateSuspensionInput = (data = {}) => {
  const errors = [];
  const { reason } = data;

  if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
    errors.push('A valid suspension reason (at least 3 characters) is required.');
  } else if (reason.trim().length > 1000) {
    errors.push('Suspension reason cannot exceed 1000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateReinstatementInput = (data = {}) => {
  const errors = [];
  const { reason } = data;

  if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
    errors.push('A valid reinstatement reason (at least 3 characters) is required.');
  } else if (reason.trim().length > 1000) {
    errors.push('Reinstatement reason cannot exceed 1000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateAppealInput = (data = {}) => {
  const errors = [];
  const { reason } = data;

  if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
    errors.push('Appeal explanation must be at least 10 characters long.');
  } else if (reason.trim().length > 2000) {
    errors.push('Appeal explanation cannot exceed 2000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateAppealDecisionInput = (data = {}) => {
  const errors = [];
  const { decision, reason } = data;

  if (!decision || !['APPROVE', 'REJECT'].includes(decision)) {
    errors.push("Decision must be either 'APPROVE' or 'REJECT'.");
  }

  if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
    errors.push('A decision reason of at least 3 characters is required.');
  } else if (reason.trim().length > 1000) {
    errors.push('Decision reason cannot exceed 1000 characters.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

