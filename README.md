# GravityMermaid

GravityMermaid is a modern, interactive web workspace for editing, visualizing, and exporting Mermaid.js diagrams in real-time. Built with React and styled with vanilla CSS, it provides a feature-rich, high-performance canvas environment designed to simplify diagramming and document system architectures.

---

## Key Features

- **Live Rendering Workspace**: Real-time syntax validation and compilation of Mermaid code with a slide-up error notification drawer for instant syntax feedback.
- **Interactive Canvas**:
  - Smooth mouse drag panning and mouse wheel zooming.
  - Fit-to-screen and 1:1 scale reset options.
  - Viewport-locking capabilities to freeze the canvas view.
  - Pinch-to-zoom and drag support on mobile/touch interfaces.
- **Precision Minimap**:
  - Live scaled-down visual replica of the active diagram.
  - Bounding box indicator depicting the current viewport state.
  - Drag-and-click navigation within the minimap to pan the main canvas.
- **Custom-Tailored Editor**:
  - Sidebar layout with an adjustable resize handle.
  - Interactive brand header with instant light/dark theme toggling.
  - Synchronized line numbers that align with code edits.
  - Indentation support using the `Tab` key.
  - Undo and redo action history.
  - Option to toggle real-time auto-rendering.
- **Comprehensive Export Suite**:
  - Copy raw SVG markup directly to the clipboard.
  - Generate a shareable URL containing a Base64-encoded representation of the current diagram code.
  - Download vector SVG files.
  - Export 3x high-resolution PNG images against dark or light backdrops.
  - Print or export diagrams directly to PDF layout.
- **Predefined Diagram Templates**: Includes quick-start configurations for:
  - Microservices Checkout Flow (Flowcharts)
  - MFA Authentication Lifecycle (Sequence Diagrams)
  - SaaS Billing System ERD (Entity Relationship Diagrams)
  - E-Commerce Domain Model (Class Diagrams)
  - ATM Session State Machine (State Diagrams)
  - Product Launch Roadmap (Gantt Charts)
  - Git Branching Workflow (Git Graphs)
  - Feature Discovery (Mindmaps)

---

## Technical Architecture

The application is engineered as a client-side React single-page application built on Vite.

### Core Stack
- **Framework**: React 19
- **Bundler**: Vite 8
- **Styling**: Native CSS using a flexible HSL-based custom design system.
- **Rendering Engine**: Mermaid 11
- **Icons**: Lucide React

---

## Getting Started

Follow these steps to set up and run the application in a local development environment.

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (package manager)

### Installation
1. Locate the project directory on your local machine.
2. Open a terminal and navigate to the project root:
   ```bash
   npm install
   ```

### Development Scripts
Run the following scripts from the project root to manage the development cycle:

- **Launch Development Server**: Start the local live-reload server:
  ```bash
  npm run dev
  ```
- **Build Production Assets**: Bundle the application for production deployment:
  ```bash
  npm run build
  ```
- **Preview Production Build**: Test the output of the build folder locally:
  ```bash
  npm run preview
  ```
- **Lint Codebase**: Check code syntax and stylistic consistency:
  ```bash
  npm run lint
  ```

---

## Project Structure

```
├── .eslint.config.js       # ESLint rules and setup
├── index.html              # Entry HTML page
├── package.json            # Project dependencies and script config
├── vite.config.js          # Vite custom configuration
├── public/                 # Static assets directory
└── src/
    ├── main.jsx            # React application entry point
    ├── App.jsx             # Main workspace manager, state orchestrator, and export handlers
    ├── App.css             # Component-level styles and layout definitions
    ├── index.css           # Core styling tokens, HSL variables, utility resets, and scrollbar styles
    └── components/
        ├── Editor.jsx      # Code textarea, sync'd line numbering, and controls panel
        ├── Canvas.jsx      # Interactive zoom, pan, locking, and dimension-tracking workspace
        ├── Minimap.jsx     # Navigation panel and coordinate translating viewport box
        └── Templates.js    # Built-in diagrams and visual presets
```

---

## Customizing Configurations

GravityMermaid is constructed using CSS HSL color tokens located in `src/index.css`. You can adjust core themes, layout proportions, borders, or hover colors directly by modifying the global variables in `:root` and `[data-theme="dark"]` rules.
