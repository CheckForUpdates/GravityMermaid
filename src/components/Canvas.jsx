import React, { useState, useEffect, useRef } from "react";
import { ZoomIn, ZoomOut, Maximize, RotateCcw, Lock, Unlock } from "lucide-react";

export default function Canvas({
  svgContent,
  pan,
  setPan,
  zoom,
  setZoom,
  viewportDimensions,
  setViewportDimensions,
  diagramDimensions,
  setDiagramDimensions,
  viewportRef,
  canvasRef,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isLocked, setIsLocked] = useState(false);
  
  // Track last touch points for mobile pinch zoom
  const lastTouchDistance = useRef(0);
  const lastTouchCenter = useRef({ x: 0, y: 0 });

  // Update viewport dimensions on resize
  useEffect(() => {
    if (!viewportRef.current) return;
    
    const updateDimensions = () => {
      const rect = viewportRef.current.getBoundingClientRect();
      setViewportDimensions({
        width: rect.width,
        height: rect.height,
      });
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    
    // Observer for layout/sidebar resizes
    const observer = new ResizeObserver(updateDimensions);
    observer.observe(viewportRef.current);

    return () => {
      window.removeEventListener("resize", updateDimensions);
      observer.disconnect();
    };
  }, [viewportRef, setViewportDimensions]);

  // Read SVG dimensions from its viewBox when it changes
  useEffect(() => {
    if (!canvasRef.current || !svgContent) return;
    
    const svgEl = canvasRef.current.querySelector("svg");
    if (!svgEl) return;

    // Set interactive styles on individual elements for a premium hover feel
    svgEl.style.cursor = "default";

    // Read viewBox
    const viewBoxAttr = svgEl.getAttribute("viewBox");
    if (viewBoxAttr) {
      const parts = viewBoxAttr.split(/[\s,]+/).map(Number);
      if (parts.length === 4) {
        const [, , w, h] = parts;
        setDiagramDimensions({ width: w, height: h });
        return;
      }
    }

    // Fallback: client width/height
    const rect = svgEl.getBoundingClientRect();
    if (rect.width && rect.height) {
      // Since rect is scaled by zoom, we get the base dimensions
      setDiagramDimensions({
        width: rect.width / zoom,
        height: rect.height / zoom,
      });
    }
  }, [svgContent, canvasRef, setDiagramDimensions]);

  // Handle Dragging / Panning
  const handleMouseDown = (e) => {
    if (isLocked) return;
    // Only left click drags
    if (e.button !== 0) return;
    
    setIsDragging(true);
    setDragStart({
      x: e.clientX - pan.x,
      y: e.clientY - pan.y,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || isLocked) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Handle Smooth Wheel Zooming (centered on mouse cursor)
  const handleWheel = (e) => {
    if (isLocked) return;
    e.preventDefault();

    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    
    // Mouse coords relative to viewport
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Zoom multiplier
    const zoomFactor = 1.1;
    let factor = e.deltaY < 0 ? zoomFactor : 1 / zoomFactor;
    
    const nextZoom = Math.min(Math.max(zoom * factor, 0.05), 8);
    
    // Zoom centered math
    const cx = (mouseX - pan.x) / zoom;
    const cy = (mouseY - pan.y) / zoom;

    setZoom(nextZoom);
    setPan({
      x: mouseX - cx * nextZoom,
      y: mouseY - cy * nextZoom,
    });
  };

  // Touch handlers for mobile pinching & dragging
  const handleTouchStart = (e) => {
    if (isLocked) return;
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y,
      });
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      // Initialize pinch zoom
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      lastTouchDistance.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      lastTouchCenter.current = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (isLocked) return;
    if (isDragging && e.touches.length === 1) {
      const t = e.touches[0];
      setPan({
        x: t.clientX - dragStart.x,
        y: t.clientY - dragStart.y,
      });
    } else if (e.touches.length === 2 && viewportRef.current) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      
      const rect = viewportRef.current.getBoundingClientRect();
      const centerX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const centerY = (t1.clientY + t2.clientY) / 2 - rect.top;

      const factor = dist / lastTouchDistance.current;
      const nextZoom = Math.min(Math.max(zoom * factor, 0.05), 8);
      
      const cx = (centerX - pan.x) / zoom;
      const cy = (centerY - pan.y) / zoom;

      setZoom(nextZoom);
      setPan({
        x: centerX - cx * nextZoom,
        y: centerY - cy * nextZoom,
      });

      lastTouchDistance.current = dist;
      lastTouchCenter.current = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    lastTouchDistance.current = 0;
  };

  // Zoom Button Handlers
  const handleZoomIn = () => {
    const nextZoom = Math.min(zoom * 1.25, 8);
    // Zoom in on center of viewport
    const cx = viewportDimensions.width / 2;
    const cy = viewportDimensions.height / 2;
    const px = (cx - pan.x) / zoom;
    const py = (cy - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: cx - px * nextZoom,
      y: cy - py * nextZoom,
    });
  };

  const handleZoomOut = () => {
    const nextZoom = Math.max(zoom / 1.25, 0.05);
    const cx = viewportDimensions.width / 2;
    const cy = viewportDimensions.height / 2;
    const px = (cx - pan.x) / zoom;
    const py = (cy - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: cx - px * nextZoom,
      y: cy - py * nextZoom,
    });
  };

  const handleResetZoom = () => {
    setZoom(1);
    // Center the diagram at 1:1 scale
    setPan({
      x: (viewportDimensions.width - diagramDimensions.width) / 2,
      y: (viewportDimensions.height - diagramDimensions.height) / 2,
    });
  };

  const handleFitScreen = () => {
    if (diagramDimensions.width === 0 || diagramDimensions.height === 0) return;
    
    // Fit scale with some margin (20px padding)
    const padding = 40;
    const scaleX = (viewportDimensions.width - padding) / diagramDimensions.width;
    const scaleY = (viewportDimensions.height - padding) / diagramDimensions.height;
    const nextZoom = Math.min(Math.min(scaleX, scaleY), 4); // max zoom in fit is 4x

    setZoom(nextZoom);
    setPan({
      x: (viewportDimensions.width - diagramDimensions.width * nextZoom) / 2,
      y: (viewportDimensions.height - diagramDimensions.height * nextZoom) / 2,
    });
  };

  // Run Fit Screen on initial load of diagram
  useEffect(() => {
    if (diagramDimensions.width > 0 && diagramDimensions.height > 0) {
      handleFitScreen();
    }
  }, [diagramDimensions.width, diagramDimensions.height]);

  return (
    <div className="visualizer-container">
      {/* Interactive viewport area */}
      <div
        ref={viewportRef}
        className="canvas-viewport"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: isLocked ? "not-allowed" : isDragging ? "grabbing" : "grab" }}
      >
        <div
          ref={canvasRef}
          className="canvas-content"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />
      </div>

      {/* Floating Canvas Action Bar */}
      <div className="floating-controls glass-panel">
        <button
          onClick={handleZoomIn}
          disabled={isLocked}
          className="floating-btn"
          title="Zoom In (Wheel Up)"
        >
          <ZoomIn size={18} />
        </button>
        
        <button
          onClick={handleZoomOut}
          disabled={isLocked}
          className="floating-btn"
          title="Zoom Out (Wheel Down)"
        >
          <ZoomOut size={18} />
        </button>

        <button
          onClick={handleFitScreen}
          disabled={isLocked}
          className="floating-btn"
          title="Fit to Screen"
        >
          <Maximize size={18} />
        </button>

        <button
          onClick={handleResetZoom}
          disabled={isLocked}
          className="floating-btn"
          title="Reset Zoom (1:1)"
        >
          <RotateCcw size={18} />
        </button>

        <button
          onClick={() => setIsLocked(!isLocked)}
          className="floating-btn"
          title={isLocked ? "Unlock Canvas Drag/Zoom" : "Lock Canvas Drag/Zoom"}
          style={{ color: isLocked ? "hsl(var(--danger))" : "inherit" }}
        >
          {isLocked ? <Lock size={18} /> : <Unlock size={18} />}
        </button>

        {/* Zoom Percent indicator */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "0 8px",
            fontSize: "12px",
            fontWeight: 600,
            color: "hsl(var(--text-secondary))",
            userSelect: "none",
          }}
        >
          {Math.round(zoom * 100)}%
        </div>
      </div>
    </div>
  );
}
