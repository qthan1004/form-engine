/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Form Schema Definitions
 *
 * Pure type definitions for form structure — no framework dependency.
 * Based on JSON Form Schema pattern:
 *   - schema (SchemaNode)  = data model (what fields exist, their types & validation)
 *   - layoutSchema (LayoutNode) = presentation (how fields are arranged visually)
 */

import type { EventDefinition } from "./events";
import type { CommandDefinition } from "./commands";

// ── Condition Types ───────────────────────────────────────────

/**
 * A single condition rule evaluated against current form data.
 * Exactly one operator must be set.
 */
export interface ConditionRule {
  /** Path of the field to evaluate */
  field: string;

  /** value === target */
  eq?: unknown;

  /** value !== target */
  neq?: unknown;

  /** value is one of the array */
  in?: unknown[];

  /** value is NOT one of the array */
  notIn?: unknown[];

  /** field value is empty (null | undefined | '' | []) */
  empty?: true;

  /** field value is NOT empty */
  notEmpty?: true;
}

/**
 * Conditional display/behavior rules for a field.
 */
export interface FieldConditions {
  /** Field is visible only when this condition is true */
  visible?: ConditionRule;

  /** Field is hidden when this condition is true */
  hidden?: ConditionRule;

  /** Field is disabled when this condition is true */
  disabled?: ConditionRule;

  /** Field is required when this condition is true */
  required?: ConditionRule;
}

// ── Field Dependency Types ────────────────────────────────────

/**
 * Declarative field dependency configuration.
 * When the watched field changes, the dependent field can:
 * - filter its options
 * - clear its value
 * - become disabled
 * - auto-set its value
 */
export interface FieldDependency {
  /** Field path to watch for changes */
  watch: string;

  /**
   * Filter options based on the source field's value.
   * - `mapping`: sourceValue → allowed option values (filter existing options)
   * - `source`: async callback to load entirely new options
   */
  filterOptions?: {
    /** Static: map sourceValue → array of allowed option values */
    mapping?: Record<string, any[]>;
    /** Async: load new options based on source value */
    source?: (sourceValue: any) => Promise<Array<{ label: string; value: any }>>;
  };

  /**
   * Auto-set this field's value based on source value.
   */
  setValue?: {
    mapping: Record<string, any>;
    fallback?: any;
  };

  /**
   * Clear this field's value when source changes.
   * Only triggered by USER interaction — NOT by hydration.
   */
  clearOnChange?: boolean;

  /** Disable this field when the source field is empty */
  disableWhenEmpty?: boolean;

  /** Placeholder to show when source field is empty */
  emptyPlaceholder?: string;
}

// ── Schema Types (Data Model) ─────────────────────────────────

/**
 * A node in the schema tree.
 *
 * - `type: "object"` → group container with `properties`
 * - any other type → field node (type = component type: "input", "select", "table", etc.)
 */
export interface SchemaNode {
  /**
   * "object" = group container with child properties.
   * Anything else = field type (component to render): "input", "select", "email", "table", etc.
   */
  type: string;

  /** Open-ended metadata (user can put title, description, or anything) */
  metadata?: Record<string, any>;

  /** Child schema nodes (only when type = "object") */
  properties?: Record<string, SchemaNode>;

  // ── Field-specific properties (when type ≠ "object") ──

  /** Visual label for the field */
  label?: string;

  /** Placeholder text */
  placeholder?: string;

  /** Whether the field is mandatory */
  required?: boolean;

  /** Whether the field is disabled */
  disabled?: boolean;

  /** Whether the field is read-only */
  readOnly?: boolean;

  /** Custom CSS class name */
  className?: string;

  /** Configuration options (e.g., for select fields) */
  options?: Array<{ label: string; value: any }>;

  /** Pipeline of events for this field */
  events?: EventDefinition[];

  /** Custom validation messages */
  validationMessages?: Record<string, string>;

  /** Additional custom properties for the component */
  props?: Record<string, any>;

  /** Conditional display/behavior rules */
  conditions?: FieldConditions;

  /** Declarative field dependency (e.g., cascading dropdowns) */
  dependencies?: FieldDependency;

  /** Global commands (root level only) */
  commands?: CommandDefinition[];
}

/**
 * Root form schema — a SchemaNode tree.
 * The root must be type "object" with properties.
 */
export type FormSchema = SchemaNode;

// ── Layout Types (Presentation) ───────────────────────────────

/**
 * A node in the recursive layout tree.
 * Describes how fields are visually arranged.
 *
 * Built-in types: "row" | "column" | "section" | "field"
 * Custom types are allowed — unknown types trigger a soft error.
 */
export interface LayoutNode {
  /** Built-in: "row" | "column" | "section" | "field" + custom registered */
  type: "row" | "column" | "section" | "field" | (string & {});

  /** Field path reference (only when type = "field") */
  field?: string;

  /** Optional title for sections/groups */
  label?: string;

  /** Optional description */
  description?: string;

  /** Custom CSS class name */
  className?: string;

  /** User-defined custom metadata for extensions */
  meta?: Record<string, any>;

  /** Child nodes */
  elements?: LayoutNode[];
}

/**
 * Layout schema — IS a LayoutNode (the root node).
 * No wrapper, the root node itself is the layout.
 */
export type LayoutSchema = LayoutNode;

// ── Flat Field Type (for internal use) ────────────────────────

/**
 * A flattened field definition with path injected.
 * Produced by flattenSchema() for internal consumption by
 * commands, plugins, and the renderer.
 */
export interface FieldSchema {
  /** Full dot-path derived from schema tree position */
  path: string;

  /** Component type (copied from SchemaNode.type) */
  type: string;

  /** Visual label */
  label?: string;

  /** Placeholder text */
  placeholder?: string;

  /** Whether required */
  required?: boolean;

  /** Whether disabled */
  disabled?: boolean;

  /** Whether read-only */
  readOnly?: boolean;

  /** Custom CSS class */
  className?: string;

  /** Options for select-type fields */
  options?: Array<{ label: string; value: any }>;

  /** Event pipeline */
  events?: EventDefinition[];

  /** Custom validation messages */
  validationMessages?: Record<string, string>;

  /** Additional component props */
  props?: Record<string, any>;

  /** Conditional rules */
  conditions?: FieldConditions;

  /** Field dependency config */
  dependencies?: FieldDependency;
}

/**
 * Flat map of field path → FieldSchema.
 * Produced by flattenSchema().
 */
export type FieldSchemaMap = Record<string, FieldSchema>;

// ── Deprecated ────────────────────────────────────────────────

/**
 * @deprecated Use LayoutNode instead. Will be removed in a future version.
 */
export interface RowSchema {
  fields: FieldSchema[];
  className?: string;
}
