# Form Engine

A modular, extensible, schema-driven form engine for building dynamic forms.

```mermaid
graph LR
    FE["form-engine<br/>(React Adapter)"] --> FC["form-core<br/>(Pure TS)"]
    FP["form-plugins<br/>(Plugin Library)"] --> FC
    FE --> FP
    FC --> U["utils"]
    FP --> U

    style FC fill:#2d6a4f,color:#fff
    style FE fill:#1d3557,color:#fff
    style FP fill:#6a040f,color:#fff
    style U fill:#495057,color:#fff
```

## Modules

| Module | Description | Framework |
|--------|-------------|:---------:|
| **form-core** | Core engine: state, events, validation, commands | None (pure TS) |
| **form-engine** | React adapter: hook, renderer, built-in fields | React |
| **form-plugins** | Plugin library: hydration, dirty tracking, conditions, dependencies | None |
| **utils** | Pure helpers: deepClone, getValueByPath, isEmpty, isEqual | None |

## Features

- ✅ **Schema-Driven** — Define forms with JSON schemas
- ✅ **Fully Controlled** — External data and error management
- ✅ **Plugin Architecture** — Hydration, dirty tracking, conditional fields, field dependencies
- ✅ **Event Pipeline** — Chain transforms and validations per field
- ✅ **Command System** — Global form actions (validate, submit, reset, clear)
- ✅ **Framework-Agnostic Core** — Core has zero framework dependencies
- ✅ **TypeScript** — Full type safety

## Quick Start

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9

### Install & Run

```bash
# Clone the repo
git clone https://github.com/qthan1004/form-engine.git
cd form-engine/form-engine-demo

# Install dependencies
npm install

# Start development server
npm start
# → Opens at http://localhost:5173

# Run tests
npm test

# Type check
npx tsc --noEmit
```

### Basic Usage

```tsx
import React, { useState } from "react";
import { initializeFormEngine, FormEngineRenderer } from "./form-engine";

// Initialize once at app startup
initializeFormEngine();

function ContactForm() {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  const schema = {
    rows: [
      {
        fields: [
          {
            type: "input",
            path: "name",
            label: "Full Name",
            required: true,
            events: [{ key: "trim" }, { key: "validateRequired" }],
          },
          {
            type: "email",
            path: "email",
            label: "Email",
            events: [
              { key: "trim" },
              { key: "lowercase" },
              { key: "validateEmail" },
            ],
          },
        ],
      },
      {
        fields: [
          {
            type: "textarea",
            path: "message",
            label: "Message",
          },
        ],
      },
    ],
  };

  return (
    <FormEngineRenderer
      data={data}
      errors={errors}
      schema={schema}
      onChange={setData}
      onError={setErrors}
    />
  );
}
```

## Documentation

### Guides

| Module | English | Tiếng Việt |
|--------|---------|------------|
| form-core | [Guide](document/en/form-core-guide.md) | [Hướng dẫn](document/vi/form-core-guide.md) |
| form-engine | [Guide](document/en/form-engine-guide.md) | [Hướng dẫn](document/vi/form-engine-guide.md) |
| form-plugins | [Guide](document/en/form-plugins-guide.md) | [Hướng dẫn](document/vi/form-plugins-guide.md) |
| utils | [Guide](document/en/utils-guide.md) | [Hướng dẫn](document/vi/utils-guide.md) |

### Technical Documents

- [Architecture Overview](document/technical/architecture.md) — System layers, dependency graph, data flow
- [Plugin System](document/technical/plugin-system.md) — Plugin lifecycle, coordination, custom plugins
- [Event & Command Pipeline](document/technical/event-command-pipeline.md) — Event execution, command flow, registry

### Planning & History

See [`plan/`](plan/) for architecture proposals, implementation plans, and walkthroughs.

## Project Structure

```
form-engine/
├── form-engine-demo/           ← Main application
│   ├── src/
│   │   ├── form-core/          ← Core engine (0% React)
│   │   ├── form-engine/        ← React adapter
│   │   ├── form-plugins/       ← Plugin library
│   │   ├── utils/              ← Pure utilities
│   │   ├── App.tsx             ← Demo app
│   │   └── main.tsx            ← Entry point
│   ├── package.json
│   └── vite.config.ts
├── document/                   ← Documentation
│   ├── en/                     ← English guides
│   ├── vi/                     ← Vietnamese guides
│   └── technical/              ← Technical docs + diagrams
├── plan/                       ← Architecture plans & walkthroughs
└── README.md                   ← This file
```

## Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Start dev server | `npm start` | Launches Vite dev server |
| Run tests | `npm test` | Run all unit tests with Vitest |
| Watch tests | `npm run test:watch` | Interactive test watch mode |
| Type check | `npx tsc --noEmit` | TypeScript type checking |
| Lint | `npm run lint` | ESLint |
| Build | `npm run build` | Production build |

## License

MIT

---

**Built with ❤️ for extensibility and developer experience**
