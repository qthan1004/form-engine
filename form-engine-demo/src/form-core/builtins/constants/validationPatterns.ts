/**
 * Common Validation Patterns
 */
export const VALIDATION_PATTERNS = {
  // Basic email regex
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

  // Basic numeric regex (integers + decimals, optional negative)
  number: /^-?\d+(\.\d+)?$/,

  // URL regex (http/https)
  url: /^https?:\/\/.+\..+/,
};

