/**
 * Input validation helpers for Authentication endpoints
 */

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const validateRegisterInput = (data = {}) => {
  const errors = [];
  const { name, email, password, role } = data;

  // Name validation
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Full name is required and must be at least 2 characters long');
  }

  // Email validation
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required');
  }

  // Password validation
  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }

  // Role validation & restriction
  if (role !== undefined) {
    const normalizedRole = typeof role === 'string' ? role.trim().toUpperCase() : '';
    if (normalizedRole === 'ADMIN') {
      errors.push('Public registration as ADMIN is strictly prohibited');
    } else if (!['FINDER', 'PROVIDER'].includes(normalizedRole)) {
      errors.push('Role must be either FINDER or PROVIDER');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateLoginInput = (data = {}) => {
  const errors = [];
  const { email, password } = data;

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required');
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

