/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * React-specific Component Type Definitions
 *
 * These types involve React and stay in the form-engine (adapter) layer.
 * Schema types come from form-core.
 */

import type { ReactNode } from "react";
import type { FieldSchema, FormSchema, LayoutSchema } from "../../form-core";
import type { ConditionalFieldsPlugin } from "../../form-plugins/conditional-fields";
import type { FieldDependenciesPlugin } from "../../form-plugins/field-dependencies";

/**
 * Props passed to every field component.
 */
export interface FieldProps {
  /** Schema definition for this field */
  schema: FieldSchema;

  /**
   * Alias for `schema` — provided for convenience.
   * The renderer passes the FieldSchema as both `schema` and `field`.
   */
  field: FieldSchema;

  /** Current value of the field */
  value: any;

  /** List of validation error messages */
  errors: string[];

  /** Callback to update the value */
  onChange: (value: any) => void;

  /** Callback when the field loses focus */
  onBlur?: () => void;
}

/**
 * Props for the FormEngineRenderer component.
 */
export interface FormEngineProps {
  /** Form data object (controlled) */
  data: Record<string, any>;

  /** Form errors object (controlled) */
  errors?: Record<string, string[]>;

  /** Form schema — field definitions (SchemaNode tree) */
  schema: FormSchema;

  /** Layout schema — visual arrangement (LayoutNode tree) */
  layoutSchema: LayoutSchema;

  /** Callback when any field value changes */
  onChange: (data: Record<string, any>) => void;

  /** Callback when errors are updated */
  onError?: (errors: Record<string, string[]>) => void;

  /** Custom CSS class for the form wrapper */
  className?: string;

  /** Optional children (not standard but supported) */
  children?: ReactNode;

  /**
   * Optional ConditionalFields plugin instance.
   * When provided, the renderer will hide or disable fields based on current data.
   */
  conditionalFields?: ConditionalFieldsPlugin;

  /**
   * Optional FieldDependencies plugin instance.
   * When provided, the renderer handles cascading deps (filter options, disable, etc.).
   */
  fieldDependencies?: FieldDependenciesPlugin;
}

/**
 * Generic type for a field component.
 */
export type FieldComponent = React.ComponentType<FieldProps>;

/**
 * Component registry entry
 */
export interface ComponentRegistryEntry {
  type: string;
  component: FieldComponent;
}
