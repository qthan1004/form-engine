# Form Engine Demo App

This is a live demonstration of the **Form Engine** - a complete, extensible, plugin-driven form system for React applications.

## 🚀 Quick Start

The dev server is already running! Open your browser to:

**http://localhost:5173/**

## ✨ Features Demonstrated

### 1. **Schema-Driven Forms**

- Contact form built entirely from a JSON schema
- Multi-field rows (2 fields side-by-side)
- Various field types (input, email, select, textarea, checkbox)

### 2. **Custom Components**

- ⭐ **Rating Component** - Interactive 5-star rating system
- Fully integrated with the form engine

### 3. **Event Pipelines**

- **trim** - Remove whitespace
- **lowercase** - Convert to lowercase
- **validateRequired** - Check for empty fields
- **validateEmail** - Email format validation
- **validateMinLength** - Minimum character length
- **validateMinRating** - Custom rating validation

### 4. **Command System**

- **Auto-Fill Demo** - Populate form with sample data
- **Clear Form** - Reset all fields
- **Validate All** - Run all validations
- **Submit** - Validate and submit

### 5. **Controlled Data**

- All form data managed externally
- Real-time debug panel showing data and errors
- No internal form state

### 6. **Live Validation**

- Errors appear as you type
- Field-level validation
- Form-level validation on submit

## 🎮 How to Use

1. **Fill out the form** - Try different inputs
2. **See validation** - Leave required fields empty or enter invalid data
3. **Use Auto-Fill** - Click "Auto-Fill Demo" to populate the form
4. **Check Debug Panel** - See live data and errors
5. **Submit** - Click "Submit Form" to validate and submit

## 🛠️ Technical Details

### Architecture

- **React 18** with TypeScript
- **Vite** for fast development
- **Form Engine** - Custom form system

### Form Engine Features

- ✅ Schema-driven rendering
- ✅ Controlled data/errors
- ✅ Event pipelines
- ✅ Command system
- ✅ Component registry
- ✅ Full TypeScript support

## 📁 Project Structure

```
form-engine-demo/
├── src/
│   ├── form-engine/          # The form engine library
│   │   ├── core/             # Core logic and API
│   │   ├── registry/         # Component/event/command registries
│   │   ├── hooks/            # React hooks
│   │   ├── types/            # TypeScript definitions
│   │   ├── components/       # Built-in components
│   │   └── builtins/         # Built-in events and commands
│   ├── App.tsx               # Main demo application
│   ├── App.css               # Styling
│   └── main.tsx              # Entry point
└── index.html
```

## 🎨 Customization

The form engine is fully extensible:

- **Register custom components** - Add your own field types
- **Register custom events** - Add custom validation/transformation
- **Register custom commands** - Add global form actions

See the `App.tsx` file for examples of custom component and event registration.

## 📚 Documentation

Check the Form Engine README at:
`/form-engine/README.md`

## 🔧 Development

```bash
# Install dependencies (already done)
npm install

# Start dev server (already running)
npm run dev

# Build for production
npm run build
```

---

**Enjoy testing the Form Engine!** 🎉
