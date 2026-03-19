/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Profile Form Example
 *
 * Demonstrates schema + layoutSchema separation:
 * - schema = field definitions (SchemaNode tree)
 * - layoutSchema = visual arrangement (LayoutNode tree)
 */

import { useState, useMemo } from "react";
import {
  initializeFormEngine,
  FormEngineRenderer,
  createConditionalFields,
} from "../index";
import type { FormSchema, LayoutSchema } from "../../form-core";
import "./ExampleProfile.css";

initializeFormEngine();

// ── Schema (field definitions) ─────────────────────────────────

const profileSchema: FormSchema = {
  type: "object",
  metadata: { title: "User Profile", description: "Personal info & bank details" },
  commands: [{ key: "validateAll" }],
  properties: {
    // Basic Info
    username: {
      type: "input",
      label: "Username",
      placeholder: "e.g. john.doe",
      events: [{ key: "validateRequired" }, { key: "trim" }],
    },
    fullName: {
      type: "input",
      label: "Full Name",
      placeholder: "Your full name",
      events: [{ key: "trim" }],
    },
    email: {
      type: "email",
      label: "Email Address",
      placeholder: "you@example.com",
      events: [{ key: "validateEmail" }],
    },
    phone: {
      type: "input",
      label: "Phone Number",
      placeholder: "+84 xxx xxx xxx",
    },

    // Personal Info
    dateOfBirth: {
      type: "input",
      label: "Date of Birth",
      placeholder: "YYYY-MM-DD",
      props: { inputType: "date" },
    },
    gender: {
      type: "select",
      label: "Gender",
      options: [
        { label: "Male", value: "male" },
        { label: "Female", value: "female" },
        { label: "Other", value: "other" },
      ],
    },
    nationalId: {
      type: "input",
      label: "National ID / CCCD",
      placeholder: "12-digit ID number",
      events: [{ key: "validateRequired" }],
    },
    employmentType: {
      type: "select",
      label: "Employment Type",
      options: [
        { label: "-- Select --", value: "" },
        { label: "Employed", value: "employed" },
        { label: "Self-employed", value: "self-employed" },
        { label: "Student", value: "student" },
        { label: "Unemployed", value: "unemployed" },
      ],
    },
    companyName: {
      type: "input",
      label: "Company Name",
      placeholder: "Your employer",
      conditions: {
        visible: { field: "employmentType", in: ["employed", "self-employed"] },
      },
    },
    taxId: {
      type: "input",
      label: "Tax ID",
      placeholder: "Tax identification number",
      conditions: {
        visible: { field: "employmentType", in: ["employed", "self-employed"] },
      },
    },
    homeAddress: {
      type: "textarea",
      label: "Home Address",
      placeholder: "Street, District, City",
    },
    emergencyContacts: {
      type: "table",
      label: "Emergency Contacts",
      props: {
        columns: [
          { key: "name", label: "Name", type: "text", placeholder: "Contact name" },
          {
            key: "relationship", label: "Relationship", type: "select",
            options: [
              { label: "Parent", value: "parent" },
              { label: "Spouse", value: "spouse" },
              { label: "Sibling", value: "sibling" },
              { label: "Friend", value: "friend" },
              { label: "Other", value: "other" },
            ],
          },
          { key: "phone", label: "Phone", type: "text", placeholder: "+84..." },
        ],
        addLabel: "+ Add Contact",
        maxRows: 5,
      },
    },

    // Bank Info (nested object group)
    bank: {
      type: "object",
      metadata: { title: "Bank Information" },
      properties: {
        bankName: {
          type: "select",
          label: "Bank Name",
          options: [
            { label: "-- Select Bank --", value: "" },
            { label: "Vietcombank (VCB)", value: "vcb" },
            { label: "Techcombank (TCB)", value: "tcb" },
            { label: "BIDV", value: "bidv" },
            { label: "MBBank", value: "mb" },
            { label: "Agribank", value: "agri" },
            { label: "Sacombank", value: "stb" },
            { label: "VPBank", value: "vpb" },
            { label: "ACB", value: "acb" },
            { label: "Other", value: "other" },
          ],
        },
        accountNumber: {
          type: "input",
          label: "Account Number",
          placeholder: "e.g. 0123456789",
          events: [{ key: "validateRequired" }],
        },
        accountHolder: {
          type: "input",
          label: "Account Holder Name",
          placeholder: "Exact name on account",
          events: [{ key: "validateRequired" }, { key: "trim" }],
        },
        branchName: {
          type: "input",
          label: "Branch",
          placeholder: "e.g. Ho Chi Minh City Branch",
        },
        primaryAccount: {
          type: "checkbox",
          label: "Set as primary payment account",
        },
      },
    },
  },
};

// ── Layout Schema (visual arrangement) ─────────────────────────

const profileLayout: LayoutSchema = {
  type: "row",
  label: "User Profile",
  description: "Manage your personal information and account settings",
  className: "profile-layout",
  elements: [
    // Left column
    {
      type: "column",
      className: "profile-left",
      elements: [
        {
          type: "section",
          label: "Basic Information",
          className: "profile-card section-basic",
          elements: [
            {
              type: "row",
              elements: [
                { type: "field", field: "username" },
                { type: "field", field: "fullName" },
              ],
            },
            {
              type: "row",
              elements: [
                { type: "field", field: "email" },
                { type: "field", field: "phone" },
              ],
            },
          ],
        },
        {
          type: "section",
          label: "Personal Information",
          className: "profile-card section-personal",
          description: "💡 Try selecting Employed or Self-employed to see conditional fields.",
          elements: [
            {
              type: "row",
              elements: [
                { type: "field", field: "dateOfBirth" },
                { type: "field", field: "gender" },
              ],
            },
            {
              type: "row",
              elements: [
                { type: "field", field: "nationalId" },
                { type: "field", field: "employmentType" },
              ],
            },
            {
              type: "row",
              elements: [
                { type: "field", field: "companyName" },
                { type: "field", field: "taxId" },
              ],
            },
            {
              type: "row",
              elements: [{ type: "field", field: "homeAddress" }],
            },
            {
              type: "row",
              elements: [{ type: "field", field: "emergencyContacts" }],
            },
          ],
        },
      ],
    },
    // Right column
    {
      type: "column",
      className: "profile-right",
      elements: [
        {
          type: "section",
          label: "Bank Information",
          className: "profile-card section-bank",
          elements: [
            { type: "row", elements: [{ type: "field", field: "bank.bankName" }] },
            { type: "row", elements: [{ type: "field", field: "bank.accountNumber" }] },
            { type: "row", elements: [{ type: "field", field: "bank.accountHolder" }] },
            { type: "row", elements: [{ type: "field", field: "bank.branchName" }] },
            { type: "row", elements: [{ type: "field", field: "bank.primaryAccount" }] },
          ],
        },
      ],
    },
  ],
};

// ── Avatar Section ─────────────────────────────────────────────

const AvatarUpload = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) => {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onChange(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="avatar-upload">
      <div className="avatar-preview">
        {value ? (
          <img src={value} alt="Avatar" className="avatar-img" />
        ) : (
          <div className="avatar-placeholder">
            <span>👤</span>
          </div>
        )}
      </div>
      <label className="avatar-upload-btn">
        Change Photo
        <input
          type="file"
          accept="image/*"
          onChange={handleFile}
          style={{ display: "none" }}
        />
      </label>
    </div>
  );
};

// ── Submit Handler ─────────────────────────────────────────────

const ProfileSubmitBar = ({
  onSave,
  onReset,
}: {
  onSave: () => void;
  onReset: () => void;
}) => (
  <div className="profile-submit-bar">
    <button type="button" className="btn-reset" onClick={onReset}>
      Discard Changes
    </button>
    <button type="button" className="btn-save" onClick={onSave}>
      Save Profile
    </button>
  </div>
);

// ── Main Component ─────────────────────────────────────────────

export const ExampleProfile = () => {
  const [data, setData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [avatar, setAvatar] = useState<string>("");
  const [saved, setSaved] = useState(false);

  const conditionalFields = useMemo(
    () => createConditionalFields(profileSchema),
    [],
  );

  const handleSave = () => {
    const fullProfile = { avatar, ...data };
    console.log("Profile saved:", fullProfile);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setData({});
    setErrors({});
    setAvatar("");
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <h1>User Profile</h1>
        <p>Manage your personal information and account settings</p>
      </div>

      {saved && (
        <div className="profile-saved-toast">✅ Profile saved successfully!</div>
      )}

      <div className="profile-avatar-section">
        <AvatarUpload value={avatar} onChange={setAvatar} />
      </div>

      <FormEngineRenderer
        data={data}
        errors={errors}
        schema={profileSchema}
        layoutSchema={profileLayout}
        onChange={setData}
        onError={setErrors}
        conditionalFields={conditionalFields}
      />

      <ProfileSubmitBar onSave={handleSave} onReset={handleReset} />
    </div>
  );
};
