import { VALIDATION_MESSAGES } from "../constants/validationMessages";
import type { CommandContext } from "../../types";
import type { FormSchema, FieldSchema } from "../../types/schema";
import { flattenSchema } from "../../utils/flattenSchema";
import { isEmpty } from "../../../utils";

/**
 * Validates all fields in the form schema.
 * Executes validation events for each field and checks the 'required' property.
 */
export const validateAll = async (context: CommandContext): Promise<void> => {
  const schema = context.schema as FormSchema;
  if (!schema || schema.type !== "object" || !schema.properties) return;

  // Flatten nested schema tree → flat field map
  const allFields: FieldSchema[] = Object.values(flattenSchema(schema));

  // Run validation events for each field
  for (const field of allFields) {
    if (field.events && field.events.length > 0) {
      const value = context.getValue(field.path);
      const submitEvents = field.events.filter(
        (e) =>
          (e.key.startsWith("validate") || e.key === "validateRequired") &&
          (e.trigger === "submit" || e.trigger === "always" || !e.trigger),
      );
      if (submitEvents.length > 0) {
        await context.executeEvents(submitEvents, field.path, value, field);
      }
    }

    if (field.required) {
      const value = context.getValue(field.path);
      const requiredMessage =
        field.validationMessages?.validateRequired ||
        field.validationMessages?.required ||
        VALIDATION_MESSAGES.required;

      if (isEmpty(value)) {
        const currentErrors = context.getError(field.path);
        if (!currentErrors.includes(requiredMessage)) {
          context.setError(field.path, [...currentErrors, requiredMessage]);
        }
      } else {
        const currentErrors = context.getError(field.path);
        const filteredErrors = currentErrors.filter(
          (e) => e !== requiredMessage,
        );
        context.setError(field.path, filteredErrors);
      }
    }
  }
};
