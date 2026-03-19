/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Conditional Fields Plugin
 *
 * Per-instance plugin that evaluates `conditions` defined in FieldSchema
 * and computes which fields should be: hidden, disabled, or required.
 *
 * Supported operators: eq, neq, in, notIn, empty, notEmpty
 *
 * @example
 * ```ts
 * // In schema:
 * {
 *   type: "input",
 *   path: "companyName",
 *   conditions: {
 *     visible: { field: "employmentType", eq: "employed" },
 *   }
 * }
 *
 * // In component:
 * const conditional = createConditionalFields(schema);
 * const { isHidden, isDisabled, isRequired } = conditional;
 *
 * isHidden("companyName", formData);  // true/false
 * ```
 */

import { getValueByPath } from "../../utils";
import { isEmpty } from "../../utils";
import type {
  ConditionRule,
  FieldConditions,
  FormSchema,
  FieldSchema,
} from "../../form-core";
import type { FormEngineAPI, StateAccessor } from "../../form-core";
import { flattenSchema } from "../../form-core";
import type { SetDataFn, SetErrorsFn } from "../types";

// ── Types ─────────────────────────────────────────────────────

/**
 * Result of evaluating all conditions for one field.
 */
export interface FieldState {
  hidden: boolean;
  disabled: boolean;
  required: boolean;
}

/**
 * A map from field path → computed FieldState.
 */
export type ConditionalFieldsMap = Record<string, FieldState>;

/**
 * Public API exposed by the ConditionalFields plugin instance.
 */
export interface ConditionalFieldsPlugin {
  name: string;

  install: (
    api: FormEngineAPI,
    accessor: StateAccessor,
    setData: SetDataFn,
    setErrors: SetErrorsFn,
  ) => void;

  /**
   * Evaluate whether one specific field is hidden, given current data.
   */
  isHidden: (path: string, data: Record<string, any>) => boolean;

  /**
   * Evaluate whether one specific field is disabled, given current data.
   */
  isDisabled: (path: string, data: Record<string, any>) => boolean;

  /**
   * Evaluate whether one specific field is required, given current data.
   */
  isRequired: (path: string, data: Record<string, any>) => boolean;

  /**
   * Evaluate all fields in the schema and return the full state map.
   * Useful for passing to a renderer at once.
   */
  evaluate: (data: Record<string, any>) => ConditionalFieldsMap;
}

// ── Condition Evaluator ───────────────────────────────────────

/**
 * Evaluates a single ConditionRule against the current form data.
 * Returns true if the condition matches.
 */
export const evaluateRule = (
  rule: ConditionRule,
  data: Record<string, any>,
): boolean => {
  const value = getValueByPath(data, rule.field);

  if (rule.eq !== undefined) return value === rule.eq;
  if (rule.neq !== undefined) return value !== rule.neq;
  if (rule.in !== undefined)
    return Array.isArray(rule.in) && rule.in.includes(value);
  if (rule.notIn !== undefined)
    return Array.isArray(rule.notIn) && !rule.notIn.includes(value);
  if (rule.empty !== undefined) return isEmpty(value);
  if (rule.notEmpty !== undefined) return !isEmpty(value);

  return false;
};

/**
 * Computes the derived FieldState for a given field's conditions.
 */
export const evaluateConditions = (
  conditions: FieldConditions,
  field: FieldSchema,
  data: Record<string, any>,
): FieldState => {
  let hidden = false;
  let disabled = field.disabled ?? false;
  let required = field.required ?? false;

  // visible: field is visible ONLY if condition matches
  if (conditions.visible) {
    hidden = !evaluateRule(conditions.visible, data);
  }

  // hidden: field is hidden if condition matches
  if (conditions.hidden) {
    hidden = hidden || evaluateRule(conditions.hidden, data);
  }

  // disabled: field is disabled when condition matches
  if (conditions.disabled) {
    disabled = disabled || evaluateRule(conditions.disabled, data);
  }

  // required: field is required when condition matches
  if (conditions.required) {
    required = required || evaluateRule(conditions.required, data);
  }

  return { hidden, disabled, required };
};

// ── Plugin Factory ────────────────────────────────────────────

/**
 * Creates a ConditionalFields plugin instance scoped to a given schema.
 * Pass the schema at creation time so the plugin knows which fields exist.
 */
export const createConditionalFields = (
  schema: FormSchema,
): ConditionalFieldsPlugin => {
  // Build a flat index of path → field schema for fast lookup
  const fieldIndex: Record<string, FieldSchema> = {};

  const indexSchema = (s: FormSchema) => {
    if (!s || s.type !== "object") return;
    const flat = flattenSchema(s);
    for (const [path, field] of Object.entries(flat)) {
      fieldIndex[path] = field;
    }
  };

  indexSchema(schema);

  return {
    name: "conditional-fields",

    install: () => {
      // Re-index anytime schema changes (optional: caller can re-create the plugin)
      indexSchema(schema);
    },

    isHidden: (path, data) => {
      const field = fieldIndex[path];
      if (!field?.conditions) return false;
      return evaluateConditions(field.conditions, field, data).hidden;
    },

    isDisabled: (path, data) => {
      const field = fieldIndex[path];
      if (!field?.conditions) return field?.disabled ?? false;
      return evaluateConditions(field.conditions, field, data).disabled;
    },

    isRequired: (path, data) => {
      const field = fieldIndex[path];
      if (!field?.conditions) return field?.required ?? false;
      return evaluateConditions(field.conditions, field, data).required;
    },

    evaluate: (data) => {
      const result: ConditionalFieldsMap = {};
      for (const [path, field] of Object.entries(fieldIndex)) {
        if (field.conditions) {
          result[path] = evaluateConditions(field.conditions, field, data);
        } else {
          result[path] = {
            hidden: false,
            disabled: field.disabled ?? false,
            required: field.required ?? false,
          };
        }
      }
      return result;
    },
  };
};
