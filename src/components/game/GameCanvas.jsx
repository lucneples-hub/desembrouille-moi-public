
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { motion } from 'framer-motion';

// La GameCanvas n'a plus besoin de originalPoints, tolerance, car la logique de validation est déportée
export default function GameCanvas({ points, isPreview, onPointMove, isLocked, difficulty, width, height }) {
  const svgRef = useRef(null);
  const [dragState, setDragState] = useState({
    isDragging: false,
    draggedIndex: null,
    offset: { x: 0, y: 0 }
  });

  const getMousePosition = (e) => {
    const svg = svgRef.current;
    if (!svg) return null;
    
    const rect = svg.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] && e.touches[0].clientX);
    const clientY = (e.touches && e.touches[0] && e.touches[0].clientY) || e.clientY;

    if (clientX === undefined || clientY === undefined) return null;
    
    // The SVG has a viewBox of 0 0 400 400. We need to scale client coordinates to this viewBox.
    // The SVG's actual displayed width and height are now controlled by its parent div,
    // which maintains a 1:1 aspect ratio.
    const viewBoxWidth = 400;
    const viewBoxHeight = 400;
    
    const scaleX = viewBoxWidth / rect.width;
    const scaleY = viewBoxHeight / rect.height;
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e, index) => {
    if (isPreview || isLocked) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const mousePos = getMousePosition(e);
    if (!mousePos) return;
    
    const point = points[index];
    
    setDragState({
      isDragging: true,
      draggedIndex: index,
      offset: {
        x: mousePos.x - point.x,
        y: mousePos.y - point.y
      }
    });
  };

  const handleMouseMove = useCallback((e) => {
    if (!dragState.isDragging || dragState.draggedIndex === null) return;
    
    e.preventDefault();
    
    const mousePos = getMousePosition(e);
    if (!mousePos) return;
    
    const newX = mousePos.x - dragState.offset.x;
    const newY = mousePos.y - dragState.offset.y;
    
    const constrainedX = Math.max(15, Math.min(385, newX));
    const constrainedY = Math.max(15, Math.min(385, newY));
    
    onPointMove(dragState.draggedIndex, { x: constrainedX, y: constrainedY });
  }, [dragState, onPointMove]);

  const handleMouseUp = useCallback(() => {
    setDragState({
      isDragging: false,
      draggedIndex: null,
      offset: { x: 0, y: 0 }
    });
  }, []);

  useEffect(() => {
    if (dragState.isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleMouseMove, { passive: false });
      document.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleMouseMove);
      document.removeEventListener('touchend', handleMouseUp);
    };
  }, [dragState.isDragging, handleMouseMove, handleMouseUp]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="flex justify-center"
    >
        <svg
          ref={svgRef}
          width={width || 400}
          height={height || 400}
          viewBox="0 0 400 400"
          className="border-2 border-slate-200 rounded-xl bg-orange-200 shadow-inner select-none"
          style={{ 
            touchAction: 'none',
          }}
        >
          {/* Les zones cibles ne sont plus affichées car la validation est géométrique */}

          {/* Lignes entre points connectés */}
          {points.map((point, index) => 
            point.connections && point.connections.map(connectedIndex => (
              <motion.line
                key={`${index}-${connectedIndex}`}
                x1={point.x}
                y1={point.y}
                x2={(points[connectedIndex] && points[connectedIndex].x) || 0}
                y2={(points[connectedIndex] && points[connectedIndex].y) || 0}
                stroke={isPreview ? "#3b82f6" : "#64748b"}
                strokeWidth={isPreview ? "4" : "3"}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              />
            ))
          )}
          
          {/* Points */}
          {points.map((point, index) => (
            <motion.g key={index}>
              {/* Ergonomic improvement: Larger, invisible hit area for easier dragging */}
              {/* The previous transparent circle for hit area is removed to restore direct point interaction */}
              <motion.circle
                cx={point.x}
                cy={point.y}
                r={isPreview ? "10" : "15"}
                fill={
                  dragState.draggedIndex === index ? "#ef4444" :
                  isPreview ? "#3b82f6" : "#f8fafc"
                }
                stroke={
                  dragState.draggedIndex === index ? "#dc2626" :
                  isPreview ? "#1d4ed8" : "#3b82f6"
                }
                strokeWidth="4"
                // Add back event handlers and cursor classes to the visible circle
                className={!isPreview && !isLocked ? "cursor-grab active:cursor-grabbing" : ""}
                onMouseDown={(e) => handleMouseDown(e, index)}
                onTouchStart={(e) => handleMouseDown(e, index)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.1,
                  type: "spring",
                  stiffness: 200
                }}
                // whileHover and whileTap still provide visual feedback on the actual visible circle
                whileHover={!isPreview && !isLocked ? { scale: 1.1 } : {}}
                whileTap={!isPreview && !isLocked ? { scale: 0.95 } : {}}
              />
              {/* Les numéros sur les points sont supprimés car la difficulté est gérée par la tolérance */}
            </motion.g>
          ))}
        </svg>
    </motion.div>
  );
}
