import React, { useRef, useEffect, useState } from "react";

export default function Minimap({
  svgContent,
  pan,
  setPan,
  zoom,
  diagramDimensions,
  viewportDimensions,
}) {
  const minimapBodyRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialPan, setInitialPan] = useState({ x: 0, y: 0 });

  // Minimap size is hardcoded in CSS (width: 180px, height: 120px)
  const Mw = 180;
  const Mh = 100; // Account for the 20px header

  // Calculate layout parameters
  const Dw = diagramDimensions.width || 1;
  const Dh = diagramDimensions.height || 1;
  const Vw = viewportDimensions.width || 1;
  const Vh = viewportDimensions.height || 1;
  const s = zoom;

  const aspectDiagram = Dw / Dh;
  const aspectMinimap = Mw / Mh;

  let mScale = 1;
  let mw = Mw;
  let mh = Mh;
  let ox = 0;
  let oy = 0;

  if (aspectDiagram > aspectMinimap) {
    mScale = Mw / Dw;
    mw = Mw;
    mh = Dh * mScale;
    oy = (Mh - mh) / 2;
  } else {
    mScale = Mh / Dh;
    mh = Mh;
    mw = Dw * mScale;
    ox = (Mw - mw) / 2;
  }

  // Viewport box coordinates in minimap space
  const boxWidth = Math.max((Vw / s) * mScale, 15); // Min width 15px
  const boxHeight = Math.max((Vh / s) * mScale, 15); // Min height 15px
  const boxLeft = ox + (-pan.x / s) * mScale;
  const boxTop = oy + (-pan.y / s) * mScale;

  // Function to center/pan canvas based on click/drag inside minimap
  const updatePanFromMinimap = (clientX, clientY) => {
    if (!minimapBodyRef.current) return;
    const rect = minimapBodyRef.current.getBoundingClientRect();
    
    // Mouse coords relative to minimap body
    const mx = clientX - rect.left;
    const my = clientY - rect.top;

    // We want the viewport box center to match (mx, my)
    const targetBoxLeft = mx - boxWidth / 2;
    const targetBoxTop = my - boxHeight / 2;

    // Calculate corresponding pan.x and pan.y on main canvas
    const newPanX = -s * (targetBoxLeft - ox) / mScale;
    const newPanY = -s * (targetBoxTop - oy) / mScale;

    // Bound checks to prevent dragging off to infinity
    setPan({
      x: Math.min(Math.max(newPanX, -Dw * s), Vw),
      y: Math.min(Math.max(newPanY, -Dh * s), Vh),
    });
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    updatePanFromMinimap(e.clientX, e.clientY);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    updatePanFromMinimap(e.clientX, e.clientY);
  };

  // Touch support for mobile devices
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    setIsDragging(true);
    updatePanFromMinimap(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    updatePanFromMinimap(e.touches[0].clientX, e.touches[0].clientY);
  };

  useEffect(() => {
    const handleMouseUp = () => setIsDragging(false);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchend", handleMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, []);

  return (
    <div className="minimap-panel glass-panel">
      <div className="minimap-header">Navigation Minimap</div>
      <div
        ref={minimapBodyRef}
        className="minimap-body"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      >
        {/* scaled-down duplicate of active diagram */}
        <div
          className="minimap-svg-container"
          style={{
            paddingLeft: `${ox}px`,
            paddingTop: `${oy}px`,
            width: `${mw}px`,
            height: `${mh}px`,
          }}
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />

        {/* Viewport visual bounding box indicator */}
        <div
          className="minimap-viewport-box"
          style={{
            width: `${boxWidth}px`,
            height: `${boxHeight}px`,
            transform: `translate(${boxLeft}px, ${boxTop}px)`,
          }}
        />
      </div>
    </div>
  );
}
