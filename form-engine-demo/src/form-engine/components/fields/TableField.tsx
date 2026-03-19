/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * TableField Component
 *
 * Renders a repeatable list of row objects as a table.
 * Each row contains sub-fields defined in schema.props.columns.
 *
 * @example Schema usage:
 * ```ts
 * {
 *   type: "table",
 *   path: "contacts",
 *   label: "Contacts",
 *   props: {
 *     columns: [
 *       { key: "name",  label: "Name",  type: "text" },
 *       { key: "email", label: "Email", type: "text" },
 *       { key: "role",  label: "Role",  type: "select", options: [...] },
 *     ],
 *     addLabel: "Add Row",
 *     maxRows: 10,
 *   }
 * }
 * ```
 */

import React from "react";
import type { FieldProps } from "../../types/components";
import "./TableField.css";

interface ColumnDef {
  key: string;
  label: string;
  type?: "text" | "number" | "select" | "email";
  placeholder?: string;
  options?: Array<{ label: string; value: any }>;
  width?: string;
}

interface TableFieldProps extends FieldProps {
  // value is expected to be an array of row objects
}

export const TableField: React.FC<TableFieldProps> = ({
  field,
  value,
  errors,
  onChange,
}) => {
  const rows: Record<string, any>[] = Array.isArray(value) ? value : [];
  const columns: ColumnDef[] = field.props?.columns ?? [];
  const addLabel: string = field.props?.addLabel ?? "+ Add Row";
  const maxRows: number = field.props?.maxRows ?? 50;
  const minRows: number = field.props?.minRows ?? 0;

  const handleCellChange = (rowIndex: number, key: string, cellValue: any) => {
    const updated = rows.map((row, i) =>
      i === rowIndex ? { ...row, [key]: cellValue } : row,
    );
    onChange(updated);
  };

  const addRow = () => {
    if (rows.length >= maxRows) return;
    const emptyRow: Record<string, any> = {};
    columns.forEach((col) => { emptyRow[col.key] = ""; });
    onChange([...rows, emptyRow]);
  };

  const removeRow = (rowIndex: number) => {
    if (rows.length <= minRows) return;
    onChange(rows.filter((_, i) => i !== rowIndex));
  };

  const renderCell = (row: Record<string, any>, rowIndex: number, col: ColumnDef) => {
    const cellValue = row[col.key] ?? "";

    if (col.type === "select" && col.options) {
      return (
        <select
          className="table-cell-select"
          value={cellValue}
          onChange={(e) => handleCellChange(rowIndex, col.key, e.target.value)}
        >
          <option value="">-- select --</option>
          {col.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    return (
      <input
        className="table-cell-input"
        type={col.type === "number" ? "number" : col.type === "email" ? "email" : "text"}
        value={cellValue}
        placeholder={col.placeholder ?? col.label}
        onChange={(e) =>
          handleCellChange(
            rowIndex,
            col.key,
            col.type === "number" ? Number(e.target.value) : e.target.value,
          )
        }
      />
    );
  };

  // Flatten errors to a simple string for display
  const errorList = Array.isArray(errors) ? errors : [];

  return (
    <div className="table-field">
      {field.label && (
        <label className="table-field-label">
          {field.label}
          {field.required && <span className="table-field-required"> *</span>}
        </label>
      )}

      <div className="table-field-wrapper">
        <table className="table-field-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                  {col.label}
                </th>
              ))}
              <th className="table-field-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="table-field-empty">
                  No rows yet. Click "{addLabel}" to add one.
                </td>
              </tr>
            )}
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="table-field-row">
                {columns.map((col) => (
                  <td key={col.key}>{renderCell(row, rowIndex, col)}</td>
                ))}
                <td className="table-field-actions">
                  <button
                    type="button"
                    className="table-row-remove"
                    onClick={() => removeRow(rowIndex)}
                    disabled={rows.length <= minRows}
                    title="Remove row"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length < maxRows && (
        <button type="button" className="table-add-row" onClick={addRow}>
          {addLabel}
        </button>
      )}

      {errorList.length > 0 && (
        <div className="table-field-errors">
          {errorList.map((err, i) => (
            <span key={i} className="table-field-error-msg">
              {err}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
