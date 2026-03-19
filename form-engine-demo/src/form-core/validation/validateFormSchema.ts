/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Schema & Layout Validation
 *
 * Validates the structure of FormSchema and LayoutSchema before rendering.
 * Catches misconfigurations early to prevent runtime crashes.
 */

import type { FieldSchemaMap } from "../types/schema";
import { flattenSchema } from "../utils/flattenSchema";

// ── Types ─────────────────────────────────────────────────────

export interface SchemaError {
  code: string;
  message: string;
  path?: string;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: SchemaError[];
  softErrors: SchemaError[];
  warnings: SchemaError[];
}

// ── Constants ─────────────────────────────────────────────────

const BUILT_IN_LAYOUT_TYPES = ["row", "column", "section", "field"];
const MAX_DEPTH = 10;

// ── SchemaNode Validation ─────────────────────────────────────

function validateSchemaNode(
  node: any,
  result: SchemaValidationResult,
  nodePath: string = "schema",
): void {
  if (!node || typeof node !== "object") {
    result.errors.push({
      code: "INVALID_SCHEMA_NODE",
      message: `Schema node at "${nodePath}" must be a non-null object.`,
      path: nodePath,
    });
    return;
  }

  if (!node.type || typeof node.type !== "string") {
    result.errors.push({
      code: "MISSING_NODE_TYPE",
      message: `Schema node at "${nodePath}" is missing a valid "type" property.`,
      path: nodePath,
    });
    return;
  }

  if (node.type === "object") {
    // Validate container node
    if (node.properties !== undefined) {
      if (typeof node.properties !== "object" || node.properties === null || Array.isArray(node.properties)) {
        result.errors.push({
          code: "INVALID_PROPERTIES",
          message: `Schema node at "${nodePath}".properties must be a non-null object.`,
          path: nodePath,
        });
      } else {
        for (const [key, child] of Object.entries(node.properties)) {
          validateSchemaNode(child, result, `${nodePath}.properties.${key}`);
        }
      }
    }
  } else {
    // Validate field node
    if (node.events !== undefined && !Array.isArray(node.events)) {
      result.errors.push({
        code: "INVALID_FIELD_EVENTS",
        message: `Field "${nodePath}".events must be an array.`,
        path: nodePath,
      });
    }

    if (node.options !== undefined && !Array.isArray(node.options)) {
      result.errors.push({
        code: "INVALID_FIELD_OPTIONS",
        message: `Field "${nodePath}".options must be an array.`,
        path: nodePath,
      });
    }

    if (node.conditions !== undefined && (typeof node.conditions !== "object" || node.conditions === null)) {
      result.errors.push({
        code: "INVALID_FIELD_CONDITIONS",
        message: `Field "${nodePath}".conditions must be a non-null object.`,
        path: nodePath,
      });
    }
  }
}

// ── LayoutNode Validation ─────────────────────────────────────

function validateLayoutNode(
  node: any,
  flatFields: FieldSchemaMap,
  result: SchemaValidationResult,
  fieldRefs: string[],
  nodePath: string = "layoutSchema",
  depth: number = 0,
): void {
  if (!node || typeof node !== "object") {
    result.errors.push({
      code: "INVALID_LAYOUT_NODE",
      message: `Layout node at "${nodePath}" must be a non-null object.`,
      path: nodePath,
    });
    return;
  }

  if (!node.type || typeof node.type !== "string") {
    result.errors.push({
      code: "INVALID_NODE_TYPE",
      message: `Layout node at "${nodePath}" is missing a valid "type" property.`,
      path: nodePath,
    });
    return;
  }

  if (depth > MAX_DEPTH) {
    result.warnings.push({
      code: "DEEP_NESTING",
      message: `Layout tree exceeds ${MAX_DEPTH} levels at "${nodePath}".`,
      path: nodePath,
    });
    return;
  }

  if (node.type === "field") {
    if (!node.field || typeof node.field !== "string") {
      result.errors.push({
        code: "MISSING_FIELD_PROP",
        message: `Layout field node at "${nodePath}" is missing a valid "field" property.`,
        path: nodePath,
      });
      return;
    }

    fieldRefs.push(node.field);

    if (!flatFields[node.field]) {
      result.softErrors.push({
        code: "ORPHAN_FIELD_REF",
        message: `Field "${node.field}" is referenced in layout but not defined in schema.`,
        path: `${nodePath}.field="${node.field}"`,
      });
    }

    if (node.elements) {
      result.warnings.push({
        code: "FIELD_NODE_HAS_ELEMENTS",
        message: `Field node "${node.field}" at "${nodePath}" has "elements" — field nodes should not have children.`,
        path: nodePath,
      });
    }
  } else if (!BUILT_IN_LAYOUT_TYPES.includes(node.type)) {
    // Unknown layout type — soft error
    result.softErrors.push({
      code: "UNKNOWN_LAYOUT_TYPE",
      message: `Type "${node.type}" has not been defined.`,
      path: nodePath,
    });
  }

  // Container nodes: validate elements
  if (node.type !== "field") {
    if (node.elements !== undefined && !Array.isArray(node.elements)) {
      result.errors.push({
        code: "INVALID_ELEMENTS",
        message: `Layout node at "${nodePath}".elements must be an array.`,
        path: nodePath,
      });
      return;
    }

    if (Array.isArray(node.elements)) {
      node.elements.forEach((child: any, i: number) => {
        validateLayoutNode(
          child, flatFields, result, fieldRefs,
          `${nodePath}.elements[${i}]`, depth + 1,
        );
      });
    }
  }
}

// ── Main Validators ───────────────────────────────────────────

/**
 * Validates a FormSchema (SchemaNode tree).
 */
export function validateFormSchema(schema: any): SchemaValidationResult {
  const result: SchemaValidationResult = {
    valid: true, errors: [], softErrors: [], warnings: [],
  };

  if (!schema || typeof schema !== "object") {
    result.valid = false;
    result.errors.push({ code: "INVALID_SCHEMA", message: "Schema must be a non-null object." });
    return result;
  }

  if (schema.type !== "object") {
    result.valid = false;
    result.errors.push({ code: "INVALID_ROOT_TYPE", message: 'Root schema node must have type "object".' });
    return result;
  }

  if (!schema.properties || typeof schema.properties !== "object") {
    result.valid = false;
    result.errors.push({ code: "MISSING_PROPERTIES", message: 'Root schema must have a "properties" object.' });
    return result;
  }

  validateSchemaNode(schema, result);

  // Check condition references
  try {
    const flat = flattenSchema(schema);
    for (const [key, field] of Object.entries(flat)) {
      if (!field || typeof field !== "object") continue;
      if (field.conditions) {
        const conditionKeys = ["visible", "hidden", "disabled", "required"] as const;
        for (const condKey of conditionKeys) {
          const rule = field.conditions[condKey];
          if (rule && rule.field && !(rule.field in flat)) {
            result.warnings.push({
              code: "CONDITION_REF_MISSING",
              message: `Field "${key}".conditions.${condKey} references "${rule.field}" which is not in schema.`,
              path: `fields.${key}.conditions.${condKey}`,
            });
          }
        }
      }
    }
  } catch {
    // flattenSchema may fail if schema is malformed — we've already reported errors
  }

  if (result.errors.length > 0) result.valid = false;
  return result;
}

/**
 * Validates a LayoutSchema against a FormSchema.
 */
export function validateLayoutSchema(
  layoutSchema: any,
  schema: any,
): SchemaValidationResult {
  const result: SchemaValidationResult = {
    valid: true, errors: [], softErrors: [], warnings: [],
  };

  if (!layoutSchema || typeof layoutSchema !== "object") {
    result.valid = false;
    result.errors.push({ code: "INVALID_LAYOUT", message: "LayoutSchema must be a non-null object." });
    return result;
  }

  if (!layoutSchema.type || typeof layoutSchema.type !== "string") {
    result.valid = false;
    result.errors.push({ code: "MISSING_LAYOUT_TYPE", message: "LayoutSchema root must have a valid type." });
    return result;
  }

  // Flatten schema for field ref checking
  let flatFields: FieldSchemaMap = {};
  try {
    if (schema && typeof schema === "object" && schema.type === "object") {
      flatFields = flattenSchema(schema);
    }
  } catch {
    // schema may be invalid
  }

  const fieldRefs: string[] = [];
  validateLayoutNode(layoutSchema, flatFields, result, fieldRefs);

  // Check duplicates
  const seen = new Set<string>();
  for (const ref of fieldRefs) {
    if (seen.has(ref)) {
      result.warnings.push({
        code: "DUPLICATE_FIELD_REF",
        message: `Field "${ref}" appears more than once in the layout tree.`,
        path: ref,
      });
    }
    seen.add(ref);
  }

  if (result.errors.length > 0) result.valid = false;
  return result;
}
