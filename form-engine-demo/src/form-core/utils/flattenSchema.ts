/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Flatten Schema Utility
 *
 * Converts a nested SchemaNode tree into a flat Record<string, FieldSchema>
 * keyed by dot-notation paths. Used internally by commands, plugins, and the renderer.
 *
 * @example
 * ```ts
 * const flat = flattenSchema(schema);
 * // { "username": { path: "username", type: "input", ... },
 * //   "bank.bankName": { path: "bank.bankName", type: "select", ... } }
 * ```
 */

import type { SchemaNode, FieldSchema, FieldSchemaMap } from "../types/schema";

/**
 * Recursively flattens a SchemaNode tree into a flat map.
 *
 * - `type: "object"` nodes are traversed recursively via `properties`
 * - All other types are treated as field nodes
 *
 * @param node - The schema node to flatten
 * @param prefix - Current path prefix (for dot notation)
 * @returns Flat map of path → FieldSchema
 */
export function flattenSchema(
  node: SchemaNode,
  prefix: string = "",
): FieldSchemaMap {
  const result: FieldSchemaMap = {};

  if (node.type === "object") {
    // Group node — recurse into properties
    if (node.properties) {
      for (const [key, child] of Object.entries(node.properties)) {
        const childPath = prefix ? `${prefix}.${key}` : key;
        Object.assign(result, flattenSchema(child, childPath));
      }
    }
  } else {
    // Field node — add to result
    if (!prefix) return result; // root-level non-object is invalid, skip

    const field: FieldSchema = {
      path: prefix,
      type: node.type,
      label: node.label,
      placeholder: node.placeholder,
      required: node.required,
      disabled: node.disabled,
      readOnly: node.readOnly,
      className: node.className,
      options: node.options,
      events: node.events,
      validationMessages: node.validationMessages,
      props: node.props,
      conditions: node.conditions,
      dependencies: node.dependencies,
    };

    result[prefix] = field;
  }

  return result;
}
