import { useState } from "react";
import "./App.css";
import AdvancedExample from "./form-engine/examples/example-advanced";
import BasicExample from "./form-engine/examples/example-basic";
import CustomComponentExample from "./form-engine/examples/example-custom-component";
import RelationshipExample from "./form-engine/examples/example-relationships";
import LoadDataExample from "./form-engine/examples/example-load-data";
import { ExampleProfile } from "./form-engine/examples/example-profile";

type DemoTab = "profile" | "advanced" | "basic" | "custom" | "relationships" | "loaddata";

const TABS: Array<{ id: DemoTab; icon: string; label: string }> = [
  { id: "profile",       icon: "👤", label: "Profile Form" },
  { id: "relationships", icon: "🔗", label: "Field Relationships" },
  { id: "advanced",      icon: "🎯", label: "Advanced Demo" },
  { id: "custom",        icon: "⭐", label: "Custom Components" },
  { id: "basic",         icon: "📝", label: "Basic Form" },
  { id: "loaddata",      icon: "📥", label: "Load Data" },
];

function App() {
  const [activeDemo, setActiveDemo] = useState<DemoTab>("profile");

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🚀 Form Engine Demo</h1>
        <p>A complete, extensible, plugin-driven form engine for React applications</p>
      </header>

      <div
        className="demo-tabs"
        style={{
          display: "flex",
          gap: "10px",
          justifyContent: "center",
          padding: "16px 20px",
          borderBottom: "2px solid #e5e7eb",
          flexWrap: "wrap",
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveDemo(tab.id)}
            style={{
              padding: "10px 20px",
              backgroundColor: activeDemo === tab.id ? "#6366f1" : "#f3f4f6",
              color: activeDemo === tab.id ? "white" : "#1a1a1a",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
              transition: "all 0.2s",
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="main-content">
        {activeDemo === "profile"       && <ExampleProfile />}
        {activeDemo === "loaddata"      && <LoadDataExample />}
        {activeDemo === "relationships" && <RelationshipExample />}
        {activeDemo === "advanced"      && <AdvancedExample />}
        {activeDemo === "custom"        && <CustomComponentExample />}
        {activeDemo === "basic"         && <BasicExample />}
      </div>

      <footer className="app-footer">
        <p>
          Built with ❤️ using the Form Engine | Check the console for detailed logs
        </p>
      </footer>
    </div>
  );
}

export default App;
