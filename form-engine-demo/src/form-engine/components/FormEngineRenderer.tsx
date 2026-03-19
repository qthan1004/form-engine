/**
 * Form Engine Renderer
 *
 * Main React component for rendering forms based on schema + layoutSchema.
 * Acts as a React adapter — imports core logic from form-core.
 */

import React, { useEffect, useMemo } from "react";
import type { FormEngineProps } from "../types/components";
import { useFormEngine } from "../hooks";
import { getComponent } from "../registry/components";
import type { FieldSchema, LayoutNode, FieldSchemaMap } from "../../form-core";
import { flattenSchema, validateFormSchema, validateLayoutSchema } from "../../form-core";
import type { DependencyOverridesMap } from "../../form-plugins/field-dependencies";
import "./FormEngine.css";

/**
 * FormEngineRenderer Component
 *
 * Renders a complete form based on schema (field definitions) + layoutSchema (visual layout).
 */
export const FormEngineRenderer: React.FC<FormEngineProps> = ({
  data,
  errors = {},
  schema,
  layoutSchema,
  onChange,
  onError,
  className = "",
  conditionalFields,
  fieldDependencies,
}) => {
  // Initialize Form Engine API
  const api = useFormEngine(data, errors, schema, onChange, onError);

  // ── Flatten schema → flat field map ──────────────────────
  const flatFields: FieldSchemaMap = useMemo(
    () => flattenSchema(schema),
    [schema],
  );

  // ── Schema Validation ────────────────────────────────────
  const schemaValidation = useMemo(() => validateFormSchema(schema), [schema]);
  const layoutValidation = useMemo(
    () => validateLayoutSchema(layoutSchema, schema),
    [layoutSchema, schema],
  );

  // Log warnings to console
  useEffect(() => {
    const allWarnings = [...schemaValidation.warnings, ...layoutValidation.warnings];
    const allSoft = [...schemaValidation.softErrors, ...layoutValidation.softErrors];
    for (const w of allWarnings) {
      console.warn(`[FormEngine] ${w.code}: ${w.message}`);
    }
    for (const s of allSoft) {
      console.warn(`[FormEngine] ${s.code}: ${s.message}`);
    }
  }, [schemaValidation, layoutValidation]);

  // Execute schema-level commands on mount
  useEffect(() => {
    if (schema.commands && schema.commands.length > 0) {
      schema.commands.forEach((cmd: { key: string; args?: unknown }) => {
        api.executeCommand(cmd.key, cmd.args);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema.commands]);

  /**
   * Compute conditional state map.
   */
  const conditionalMap = useMemo(() => {
    if (!conditionalFields) return null;
    return conditionalFields.evaluate(data);
  }, [conditionalFields, data]);

  /**
   * Compute dependency overrides map.
   */
  const depOverrides: DependencyOverridesMap = useMemo(() => {
    if (!fieldDependencies) return {};
    return fieldDependencies.resolveAll(data);
  }, [fieldDependencies, data]);

  /**
   * Handles field value changes.
   */
  const handleFieldChange = async (field: FieldSchema, newValue: unknown) => {
    const fieldPath = field.path;

    const changeEvents = (field.events || []).filter(
      (event) =>
        !event.trigger ||
        event.trigger === "change" ||
        event.trigger === "always",
    );

    if (changeEvents.length > 0) {
      const hasSubmitValidation = (field.events || []).some(
        (event) =>
          event.trigger === "submit" && event.key.startsWith("validate"),
      );
      if (hasSubmitValidation) {
        api.setError(fieldPath, []);
      }

      const finalValue = await api.executeEvents(
        changeEvents,
        fieldPath,
        newValue,
        field,
      );

      api.setValue(fieldPath, finalValue);
    } else {
      api.setValue(fieldPath, newValue);
    }

    // Trigger field dependencies (user interaction only)
    if (fieldDependencies && fieldDependencies.hasDependents(fieldPath)) {
      const currentValue = api.getValue(fieldPath);
      fieldDependencies.handleChange(fieldPath, currentValue, api.getData());
    }
  };

  /**
   * Handles field blur event.
   */
  const handleFieldBlur = async (field: FieldSchema) => {
    const fieldPath = field.path;

    if (field.events && field.events.length > 0) {
      const blurEvents = field.events.filter(
        (event) => event.trigger === "blur" || event.trigger === "always",
      );

      if (blurEvents.length > 0) {
        const currentValue = api.getValue(fieldPath);
        await api.executeEvents(blurEvents, fieldPath, currentValue, field);
      }
    }
  };

  /**
   * Renders a single field from flatFields.
   */
  const renderField = (field: FieldSchema, index: number) => {
    const fieldPath = field.path;

    const condState = conditionalMap?.[fieldPath];
    if (condState?.hidden) return null;

    const FieldComponent = getComponent(field.type);

    if (!FieldComponent) {
      console.warn(`Component type "${field.type}" is not registered.`);
      return (
        <div key={index} className="form-field-error">
          Unknown field type: {field.type}
        </div>
      );
    }

    const fieldValue = fieldPath
      .split(".")
      .reduce(
        (obj: Record<string, unknown>, key: string) =>
          obj?.[key] as Record<string, unknown>,
        data as Record<string, unknown>,
      );
    const fieldErrors =
      (fieldPath
        .split(".")
        .reduce(
          (obj: Record<string, unknown>, key: string) =>
            obj?.[key] as Record<string, unknown>,
          errors as Record<string, unknown>,
        ) as unknown as string[]) || [];

    const resolvedField: FieldSchema = condState
      ? {
          ...field,
          disabled: condState.disabled,
          required: condState.required,
        }
      : field;

    // Merge dependency overrides (options, disabled, placeholder)
    const depOvr = depOverrides[fieldPath];
    const finalField: FieldSchema = depOvr
      ? {
          ...resolvedField,
          ...(depOvr.options !== undefined && { options: depOvr.options }),
          ...(depOvr.disabled !== undefined && { disabled: depOvr.disabled }),
          ...(depOvr.placeholder !== undefined && { placeholder: depOvr.placeholder }),
        }
      : resolvedField;

    return (
      <div key={index} className="form-field-wrapper">
        <FieldComponent
          schema={finalField}
          field={finalField}
          value={fieldValue}
          errors={fieldErrors}
          onChange={(value) => handleFieldChange(field, value)}
          onBlur={() => handleFieldBlur(field)}
        />
      </div>
    );
  };

  /**
   * Recursively renders a LayoutNode.
   */
  const renderNode = (node: LayoutNode, index: number): React.ReactNode => {
    if (!node || !node.type) return null;

    switch (node.type) {
      case "field": {
        if (!node.field || !flatFields[node.field]) {
          return (
            <div key={index} className="form-field-missing">
              ⚠ Field &quot;{node.field ?? "(empty)"}&quot; has not been defined
            </div>
          );
        }
        return renderField(flatFields[node.field], index);
      }

      case "row": {
        const visibleChildren = node.elements?.filter((child) => {
          if (child.type === "field" && child.field) {
            return !conditionalMap?.[child.field]?.hidden;
          }
          return true;
        });
        const fieldCount =
          visibleChildren?.length || node.elements?.length || 0;
        return (
          <div
            key={index}
            className={`form-row form-row-${fieldCount} ${node.className || ""}`}
          >
            {Array.isArray(node.elements) &&
              node.elements.map((child, i) => renderNode(child, i))}
          </div>
        );
      }

      case "column":
        return (
          <div
            key={index}
            className={`form-column ${node.className || ""}`}
          >
            {Array.isArray(node.elements) &&
              node.elements.map((child, i) => renderNode(child, i))}
          </div>
        );

      case "section":
        return (
          <div
            key={index}
            className={`form-section ${node.className || ""}`}
          >
            {node.label && <h3>{node.label}</h3>}
            {node.description && (
              <p className="form-section-description">{node.description}</p>
            )}
            {Array.isArray(node.elements) &&
              node.elements.map((child, i) => renderNode(child, i))}
          </div>
        );

      default:
        // Unknown layout type — soft error
        return (
          <div key={index} className="form-layout-unknown">
            ⚠ Type &quot;{node.type}&quot; has not been defined
          </div>
        );
    }
  };

  // ── Block render if schema has critical errors ───────────
  if (!schemaValidation.valid) {
    return (
      <div className={`form-engine form-engine-error ${className}`}>
        <h3>⚠ Schema Error</h3>
        <ul>
          {schemaValidation.errors.map((err, i) => (
            <li key={i}>
              <strong>{err.code}</strong>: {err.message}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (!layoutValidation.valid) {
    return (
      <div className={`form-engine form-engine-error ${className}`}>
        <h3>⚠ Layout Error</h3>
        <ul>
          {layoutValidation.errors.map((err, i) => (
            <li key={i}>
              <strong>{err.code}</strong>: {err.message}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className={`form-engine ${className}`}>
      {layoutSchema.label && (
        <h2 className="form-title">{layoutSchema.label}</h2>
      )}
      {layoutSchema.description && (
        <p className="form-description">{layoutSchema.description}</p>
      )}
      <div className="form-body">
        {renderNode(layoutSchema, 0)}
      </div>
    </div>
  );
};
