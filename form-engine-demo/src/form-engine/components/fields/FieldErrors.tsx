/**
 * FieldErrors Component
 *
 * Component to display a list of validation errors for a field.
 */

import React from "react";

export const FieldErrors: React.FC<{ errors: string[] }> = ({ errors }) => {
  if (!errors || errors.length === 0) return null;

  return (
    <div className="field-errors">
      {errors.map((error, index) => (
        <div key={index} className="field-error-message">
          {error}
        </div>
      ))}
    </div>
  );
};
