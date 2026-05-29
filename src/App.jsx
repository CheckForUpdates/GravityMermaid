import React, { useState, useEffect, useRef } from "react";
import mermaid from "mermaid";
import { Download, Share2, Clipboard, Image as ImageIcon, AlertCircle, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Editor from "./components/Editor";
import Canvas from "./components/Canvas";
import Minimap from "./components/Minimap";
import { TEMPLATES } from "./components/Templates";

// Initialize mermaid library default
mermaid.initialize({
  startOnLoad: false,
  securityLevel: "loose",
  fontFamily: "var(--font-sans)",
  flowchart: { useMaxWidth: false, htmlLabels: true },
  sequence: { useMaxWidth: false },
  gantt: { useMaxWidth: false },
  theme: "dark",
});

export default function App() {
  // Theme State (Default to system preference or dark)
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("gravity-mermaid-theme");
    if (saved) return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  // Editor State
  const [code, setCode] = useState(() => {
    // Load shared code from URL if present
    const hash = window.location.hash;
    if (hash && hash.startsWith("#code=")) {
      try {
        const base64Code = hash.substring(6);
        const decoded = atob(decodeURIComponent(base64Code));
        if (decoded) return decoded;
      } catch (e) {
        console.error("Failed to parse URL hash code", e);
      }
    }
    const saved = localStorage.getItem("gravity-mermaid-code");
    return saved || TEMPLATES.flowchart.code;
  });

  const [svgContent, setSvgContent] = useState("");
  const [error, setError] = useState(null);
  const [autoRender, setAutoRender] = useState(true);
  
  // History Undo/Redo State
  const [history, setHistory] = useState([code]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const isUndoRedoAction = useRef(false);

  // Layout Sidebar Resize State
  const [sidebarWidth, setSidebarWidth] = useState(460);
  const [isResizing, setIsResizing] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Zoom / Pan Viewport State
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [viewportDimensions, setViewportDimensions] = useState({ width: 1, height: 1 });
  const [diagramDimensions, setDiagramDimensions] = useState({ width: 0, height: 0 });

  // Floating menu/toast states
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const viewportRef = useRef(null);
  const canvasRef = useRef(null);

  // Update HTML theme attribute on theme change
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("gravity-mermaid-theme", theme);

    // Re-initialize mermaid with current theme
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      fontFamily: "var(--font-sans)",
      flowchart: { useMaxWidth: false, htmlLabels: true },
      sequence: { useMaxWidth: false },
      gantt: { useMaxWidth: false },
      theme: theme === "dark" ? "dark" : "default",
    });

    // Re-render current code to apply theme
    if (code) {
      triggerRender(code);
    }
  }, [theme]);

  // Sidebar drag resizing listener
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing) return;
      // Constraint sidebar width
      const nextWidth = Math.min(Math.max(e.clientX, 320), 700);
      setSidebarWidth(nextWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
    } else {
      document.body.style.cursor = "default";
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // Toast auto-dismissal
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast({ show: false, message: "", type: "success" });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  // Debounced Real-time Compilation
  useEffect(() => {
    // Save to local storage on change
    localStorage.setItem("gravity-mermaid-code", code);

    // Skip pushing history if we are in middle of undo/redo action
    if (!isUndoRedoAction.current) {
      const timer = setTimeout(() => {
        // Record history state if content changed
        setHistory((prev) => {
          const updated = prev.slice(0, historyIndex + 1);
          if (updated[updated.length - 1] !== code) {
            updated.push(code);
            setHistoryIndex(updated.length - 1);
          }
          return updated;
        });
      }, 800);

      if (autoRender) {
        const renderTimer = setTimeout(() => {
          triggerRender(code);
        }, 350);
        return () => {
          clearTimeout(renderTimer);
          clearTimeout(timer);
        };
      }
      return () => clearTimeout(timer);
    } else {
      isUndoRedoAction.current = false;
    }
  }, [code, autoRender]);

  // Render orchestrator
  const triggerRender = async (sourceCode) => {
    if (!sourceCode.trim()) {
      setSvgContent("");
      setError(null);
      return;
    }

    try {
      const renderId = "mermaid-svg-" + Math.floor(Math.random() * 100000);
      
      // Parse to ensure valid syntax
      await mermaid.parse(sourceCode);
      
      // Syntax valid, proceed to render SVG
      const { svg } = await mermaid.render(renderId, sourceCode);
      setSvgContent(svg);
      setError(null);
    } catch (err) {
      // Set error log, keep existing visual diagram
      setError(err.message || "Invalid Mermaid syntax.");
    }
  };

  // Undo and Redo handlers
  const handleUndo = () => {
    if (historyIndex > 0) {
      isUndoRedoAction.current = true;
      const nextIndex = historyIndex - 1;
      setHistoryIndex(nextIndex);
      setCode(history[nextIndex]);
      triggerRender(history[nextIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      isUndoRedoAction.current = true;
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setCode(history[nextIndex]);
      triggerRender(history[nextIndex]);
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
  };

  const handleReset = () => {
    setCode(TEMPLATES.flowchart.code);
    triggerRender(TEMPLATES.flowchart.code);
    showToast("Workspace Reset to flow template");
  };

  // Base64 Shareable link creation
  const handleShare = () => {
    try {
      const base64Code = btoa(unescape(encodeURIComponent(code)));
      const shareUrl = `${window.location.origin}${window.location.pathname}#code=${base64Code}`;
      
      navigator.clipboard.writeText(shareUrl);
      showToast("Shareable link copied to clipboard!");
    } catch (err) {
      showToast("Failed to generate link.", "error");
    }
  };

  // Copy SVG content directly
  const handleCopySVG = () => {
    if (!svgContent) return;
    navigator.clipboard.writeText(svgContent);
    showToast("Raw SVG markup copied to clipboard!");
  };

  // Download Vector SVG format
  const handleDownloadSVG = () => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gravity_diagram.svg";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Downloaded SVG File successfully");
  };

  // PNG Export with High Resolution scaling
  const handleDownloadPNG = () => {
    if (!svgContent || diagramDimensions.width === 0) return;

    try {
      const svgEl = canvasRef.current.querySelector("svg");
      if (!svgEl) return;

      // Extract raw width and height
      const w = diagramDimensions.width;
      const h = diagramDimensions.height;

      // High-res multiplier (3x)
      const scale = 3;
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = theme === "dark" ? "#0b0b0c" : "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Serialize SVG
      const serialized = new XMLSerializer().serializeToString(svgEl);
      const img = new Image();
      
      // Blob URL to load SVG safely inside canvas
      const svgBlob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(svgBlob);

      img.onload = () => {
        // Draw image scaled up
        ctx.drawImage(img, 0, 0, w * scale, h * scale);
        
        // Export to PNG download
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = "gravity_diagram.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(blobUrl);
        showToast("Downloaded High-Res PNG successfully!");
      };

      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        showToast("PNG export failed. Trying fallback...", "error");
      };

      img.src = blobUrl;
    } catch (err) {
      showToast("PNG export failed.", "error");
    }
  };

  // PDF Export through standard Print page template
  const handlePrintPDF = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Export Gravity Diagram</title>
          <style>
            body {
              margin: 0;
              padding: 40px;
              display: flex;
              justify-content: center;
              align-items: center;
              background-color: white;
              height: 100vh;
              box-sizing: border-box;
            }
            svg {
              max-width: 100%;
              max-height: 100%;
              height: auto;
              width: auto;
            }
            @media print {
              body { padding: 0; }
              @page { size: landscape; }
            }
          </style>
        </head>
        <body>
          ${svgContent}
          <script>
            window.onload = () => {
              window.print();
              setTimeout(() => window.close(), 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="app-container" style={{ "--sidebar-width": `${isSidebarCollapsed ? 0 : sidebarWidth}px` }}>
      
      {/* Toast Overlay notifications */}
      {toast.show && (
        <div className="toast-msg glass-panel">
          {toast.type === "error" ? (
            <AlertCircle size={16} style={{ color: "hsl(var(--danger))" }} />
          ) : (
            <Clipboard size={16} style={{ color: "hsl(var(--accent))" }} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Code Editor Panel */}
      <Editor
        style={{
          width: isSidebarCollapsed ? 0 : sidebarWidth,
          minWidth: isSidebarCollapsed ? 0 : 320,
          borderRight: isSidebarCollapsed ? "none" : "1px solid hsl(var(--border))",
          visibility: isSidebarCollapsed ? "hidden" : "visible",
          transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
        }}
        code={code}
        setCode={setCode}
        error={error}
        theme={theme}
        setTheme={setTheme}
        autoRender={autoRender}
        setAutoRender={setAutoRender}
        onManualRender={() => triggerRender(code)}
        undo={handleUndo}
        redo={handleRedo}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onReset={handleReset}
      />

      {/* Resize handle bar */}
      {!isSidebarCollapsed && (
        <div
          className={`resize-handle ${isResizing ? "active" : ""}`}
          onMouseDown={() => setIsResizing(true)}
        />
      )}

      {/* Canvas Workspace Visualizer */}
      <Canvas
        svgContent={svgContent}
        pan={pan}
        setPan={setPan}
        zoom={zoom}
        setZoom={setZoom}
        viewportDimensions={viewportDimensions}
        setViewportDimensions={setViewportDimensions}
        diagramDimensions={diagramDimensions}
        setDiagramDimensions={setDiagramDimensions}
        viewportRef={viewportRef}
        canvasRef={canvasRef}
      />

      {/* Floating Sidebar Toggle Button */}
      <div className="floating-controls glass-panel" style={{ bottom: "auto", top: "24px", left: "calc(var(--sidebar-width) + 24px)", zIndex: 100 }}>
        <button
          id="sidebar-toggle-btn"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="floating-btn"
          title={isSidebarCollapsed ? "Expand Editor Panel" : "Hide Editor Panel"}
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Floating Toolbar for Exports */}
      {svgContent && (
        <div className="floating-controls glass-panel" style={{ bottom: "auto", top: "24px", left: "calc(var(--sidebar-width) + 80px)", zIndex: 100 }}>
          <button onClick={handleShare} className="floating-btn" title="Copy base64 Shareable link">
            <Share2 size={16} />
          </button>
          
          <button onClick={handleCopySVG} className="floating-btn" title="Copy raw SVG markup">
            <Clipboard size={16} />
          </button>

          {/* Export Select Drawer */}
          <div className="export-menu">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="floating-btn"
              title="Download Options"
              style={{ backgroundColor: showExportMenu ? "hsl(var(--bg-tertiary))" : "inherit" }}
            >
              <Download size={16} />
            </button>

            {showExportMenu && (
              <>
                <div
                  style={{ position: "fixed", inset: 0, zIndex: 40 }}
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="export-dropdown glass-panel">
                  <button
                    onClick={() => {
                      handleDownloadPNG();
                      setShowExportMenu(false);
                    }}
                    className="export-item"
                  >
                    <ImageIcon size={15} />
                    Download PNG (3x Scale)
                  </button>
                  <button
                    onClick={() => {
                      handleDownloadSVG();
                      setShowExportMenu(false);
                    }}
                    className="export-item"
                  >
                    <Download size={15} />
                    Download SVG (Vector)
                  </button>
                  <button
                    onClick={() => {
                      handlePrintPDF();
                      setShowExportMenu(false);
                    }}
                    className="export-item"
                  >
                    <Download size={15} />
                    Print / Export PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating live minimap overlay */}
      {svgContent && diagramDimensions.width > 0 && (
        <Minimap
          svgContent={svgContent}
          pan={pan}
          setPan={setPan}
          zoom={zoom}
          diagramDimensions={diagramDimensions}
          viewportDimensions={viewportDimensions}
        />
      )}
    </div>
  );
}
