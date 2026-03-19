import { useState } from "react";
import { FormEngineRenderer, initializeFormEngine } from "../index";
import type { FormSchema, LayoutSchema } from "../../form-core";

// Important: Initialize the engine
initializeFormEngine();

const ValidationCustomExample = () => {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  const schema: FormSchema = {
    type: "object",
    metadata: {
      title: "Custom Validation Demo",
      description: "Test how custom messages from schema override defaults",
    },
    properties: {
      email: {
        type: "text",
        label: "Email Address",
        required: true,
        events: [
          { key: "validateRequired", trigger: "blur" },
          { key: "validateEmail", trigger: "change" },
        ],
        validationMessages: {
          validateRequired: "Làm ơn nhập email của bạn!",
          validateEmail: "Email này có vẻ không đúng định dạng rồi.",
        },
      },
      username: {
        type: "text",
        label: "Default Behavior (Username)",
        required: true,
        events: [{ key: "validateRequired", trigger: "blur" }],
        // No validationMessages here -> uses defaults
      },
    },
  };

  const layout: LayoutSchema = {
    type: "column",
    elements: [
      { type: "row", elements: [{ type: "field", field: "email" }] },
      { type: "row", elements: [{ type: "field", field: "username" }] },
    ],
  };

  return (
    <div style={{ padding: "20px", maxWidth: "600px" }}>
      <FormEngineRenderer
        schema={schema}
        layoutSchema={layout}
        data={data}
        errors={errors}
        onChange={setData}
        onError={setErrors}
      />

      <div
        style={{ marginTop: "20px", padding: "10px", background: "#f5f5f5" }}
      >
        <h4>Current Data:</h4>
        <pre>{JSON.stringify(data, null, 2)}</pre>
        <h4>Current Errors:</h4>
        <pre>{JSON.stringify(errors, null, 2)}</pre>
      </div>
    </div>
  );
};

export default ValidationCustomExample;
