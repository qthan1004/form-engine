/**
 * Default Validation Messages
 */
export const VALIDATION_MESSAGES = {
  required: "This field is required",
  email: "Please enter a valid email address",
  number: "Please enter a valid number",
  integerOnly: "Please enter a whole number (no decimals)",
  url: "Please enter a valid URL",
  pattern: "This field does not match the required format",
  match: (fieldName: string) => `This field must match ${fieldName}`,
  minLength: (min: number) => `Minimum length is ${min} characters`,
  maxLength: (max: number) => `Maximum length is ${max} characters`,
  range: (min: number, max: number) =>
    `Value must be between ${min} and ${max}`,
} as const;

