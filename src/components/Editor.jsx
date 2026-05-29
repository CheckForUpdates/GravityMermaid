import React, { useRef, useEffect } from "react";
import {
  Undo2,
  Redo2,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Moon,
  AlertTriangle,
  FolderOpen
} from "lucide-react";
import { TEMPLATES } from "./Templates";

export default function Editor({
  style,
  code,
  setCode,
  error,
  theme,
  setTheme,
  autoRender,
  setAutoRender,
  onManualRender,
  undo,
  redo,
  canUndo,
  canRedo,
  onReset,
}) {
  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);

  // Sync scroll between textarea and line numbers
  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Generate line numbers array
  const lines = code.split("\n");
  const lineCount = Math.max(lines.length, 1);

  // Handle Tab key insertion inside the textarea
  const handleKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const val = e.target.value;
      const newCode = val.substring(0, start) + "    " + val.substring(end);
      setCode(newCode);

      // Reset selection range after state render completes
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  const handleTemplateChange = (e) => {
    const key = e.target.value;
    if (TEMPLATES[key]) {
      setCode(TEMPLATES[key].code);
    }
  };

  return (
    <div className="sidebar-panel" style={style}>
      {/* Brand Header */}
      <div className="editor-header">
        <h1 id="brand-title" className="brand">
          <Sparkles size={20} />
          <span>GravityMermaid</span>
        </h1>
        <button
          id="theme-toggle-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="theme-toggle"
          title="Toggle Light/Dark Theme"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Editor Toolbar */}
      <div className="editor-toolbar">
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexGrow: 1 }}>
          <FolderOpen size={16} style={{ color: "hsl(var(--text-secondary))" }} />
          <select
            id="template-select-dropdown"
            onChange={handleTemplateChange}
            defaultValue="flowchart"
            className="select-input"
            title="Load Predefined Diagram Template"
          >
            <option disabled value="">Select Template...</option>
            {Object.entries(TEMPLATES).map(([key, item]) => (
              <option key={key} value={key}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            id="editor-undo-btn"
            onClick={undo}
            disabled={!canUndo}
            className="toolbar-btn"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} />
          </button>
          
          <button
            id="editor-redo-btn"
            onClick={redo}
            disabled={!canRedo}
            className="toolbar-btn"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={15} />
          </button>

          <button
            id="editor-reset-btn"
            onClick={onReset}
            className="toolbar-btn"
            title="Clear and Reset Canvas"
          >
            <RotateCcw size={15} />
          </button>

          {!autoRender && (
            <button
              id="manual-render-btn"
              onClick={onManualRender}
              className="toolbar-btn"
              style={{ backgroundColor: "hsla(var(--accent), 0.1)", borderColor: "hsl(var(--accent))", color: "hsl(var(--accent))" }}
              title="Manual Compile (Trigger Render)"
            >
              <Play size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Auto-render toggle bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 16px",
          borderBottom: "1px solid hsl(var(--border))",
          fontSize: "12px",
          backgroundColor: "hsl(var(--bg-secondary))"
        }}
      >
        <span style={{ color: "hsl(var(--text-secondary))", fontWeight: 500 }}>Auto-Render on Edit</span>
        <input
          id="auto-render-checkbox"
          type="checkbox"
          checked={autoRender}
          onChange={(e) => setAutoRender(e.target.checked)}
          style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "hsl(var(--accent))" }}
          title="Toggle Auto-Render on input change"
        />
      </div>

      {/* Editor Main Work Area */}
      <div className="editor-workspace">
        {/* Sync'd Line Numbers */}
        <div ref={lineNumbersRef} className="editor-line-numbers">
          {Array.from({ length: lineCount }).map((_, idx) => (
            <div key={idx} style={{ height: "20.8px" }}>
              {idx + 1}
            </div>
          ))}
        </div>

        {/* Text Area */}
        <div className="editor-textarea-wrapper">
          <textarea
            id="mermaid-code-textarea"
            ref={textareaRef}
            className="editor-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            placeholder="Type your Mermaid syntax here..."
            spellCheck="false"
            autoFocus
          />
        </div>

        {/* Slide-Up Error Drawer */}
        {error && (
          <div className="error-details-drawer">
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px", fontWeight: "600" }}>
              <AlertTriangle size={16} />
              <span>Compilation Error</span>
            </div>
            <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{error}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
