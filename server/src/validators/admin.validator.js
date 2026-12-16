/**
 * Admin Moderation Input Validators
 */

export const validateRejectionInput = (data = {}) => {
  const errors = [];
  const { rejectionReason } = data;

  if (!rejectionReason || typeof rejectionReason !== 'string' || rejectionReason.trim().length < 5) {
    errors.push('A specific rejection reason of at least 5 characters is mandatory');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateSuspensionInput = (data = {}) => {
  const errors = [];
  const { reason } = data;

  if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
    errors.push('A specific suspension reason of at least 5 characters is mandatory');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateVerificationInput = (data = {}) => {
  const errors = [];
  const { verificationStatus, verificationNote } = data;

  if (!verificationStatus || !['VERIFIED', 'REJECTED'].includes(verificationStatus)) {
    errors.push("verificationStatus must be either 'VERIFIED' or 'REJECTED'");
  }

  if (verificationNote !== undefined && typeof verificationNote !== 'string') {
    errors.push('verificationNote must be a string if provided');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

