import React, { useRef, useEffect, useCallback, useState } from 'react';
import { motion } from 'framer-motion';

// La GameCanvas n'a plus besoin de originalPoints, tolerance, car la logique de validation est déportée
export default function GameCanvas({ points, isPreview, onPointMove, isLocked, difficulty, width, height, filledAreas }) {
  const svgRef = useRef(null);
  const [dragState, setDragState] = useState({
    isDragging: false,
    draggedIndex: null,
    offset: { x: 0, y: 0 },
    currentPos: null // Position pendant le drag, avant de relâcher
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
      },
      currentPos: { x: point.x, y: point.y }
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

    // Mettre à jour la position visuelle pendant le drag
    setDragState(prev => ({
      ...prev,
      currentPos: { x: constrainedX, y: constrainedY }
    }));
  }, [dragState.isDragging, dragState.draggedIndex, dragState.offset]);

  const handleMouseUp = useCallback(() => {
    // Appliquer le mouvement seulement au relâchement
    if (dragState.isDragging && dragState.draggedIndex !== null && dragState.currentPos) {
      onPointMove(dragState.draggedIndex, dragState.currentPos);
    }
    setDragState({
      isDragging: false,
      draggedIndex: null,
      offset: { x: 0, y: 0 },
      currentPos: null
    });
  }, [dragState, onPointMove]);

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
          viewBox="0 0 400 400"
          className="w-full h-auto border-2 border-slate-200 rounded-xl bg-orange-200 shadow-inner select-none"
          style={{ 
            touchAction: 'none',
            aspectRatio: '1 / 1',
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Zones remplies */}
          {filledAreas && filledAreas.map((area, areaIndex) => {
            const pathPoints = area.path.map(idx => points[idx]);
            if (!pathPoints.every(p => p)) return null;
            const pathD = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
            return (
              <path
                key={`fill-${areaIndex}`}
                d={pathD}
                fill={area.color || '#94a3b8'}
                opacity="0.6"
                className="pointer-events-none"
              />
            );
          })}

          {/* Lignes entre points connectés */}
          {points.map((point, index) => {
            const displayPoint = (dragState.draggedIndex === index && dragState.currentPos) 
              ? dragState.currentPos 
              : point;

            return point.connections && point.connections.map(connectedIndex => {
              if (index > connectedIndex) return null; // Draw only once per pair
              
              const connectedPoint = points[connectedIndex];
              const displayConnected = (dragState.draggedIndex === connectedIndex && dragState.currentPos)
                ? dragState.currentPos
                : connectedPoint;

              const curveType = point.curveTypes?.[connectedIndex];
              
              if (curveType === 'convex' || curveType === 'concave') {
                const midX = (displayPoint.x + displayConnected.x) / 2;
                const midY = (displayPoint.y + displayConnected.y) / 2;
                const dx = displayConnected.x - displayPoint.x;
                const dy = displayConnected.y - displayPoint.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const offset = distance * 0.3;
                const perpX = -dy / distance;
                const perpY = dx / distance;
                const direction = curveType === 'convex' ? 1 : -1;
                const controlX = midX + perpX * offset * direction;
                const controlY = midY + perpY * offset * direction;
                
                return (
                  <motion.path
                    key={`${index}-${connectedIndex}`}
                    d={`M ${displayPoint.x} ${displayPoint.y} Q ${controlX} ${controlY} ${displayConnected.x} ${displayConnected.y}`}
                    stroke={isPreview ? "#3b82f6" : "#64748b"}
                    strokeWidth={isPreview ? "4" : "3"}
                    fill="none"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  />
                );
              }

              return (
                <motion.line
                  key={`${index}-${connectedIndex}`}
                  x1={displayPoint.x}
                  y1={displayPoint.y}
                  x2={(displayConnected && displayConnected.x) || 0}
                  y2={(displayConnected && displayConnected.y) || 0}
                  stroke={isPreview ? "#3b82f6" : "#64748b"}
                  strokeWidth={isPreview ? "4" : "3"}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                />
              );
            });
          })}
          
          {/* Points */}
          {points.map((point, index) => {
            const displayPoint = (dragState.draggedIndex === index && dragState.currentPos) 
              ? dragState.currentPos 
              : point;

            return (
            <motion.g key={index}>
              <motion.circle
                cx={displayPoint.x}
                cy={displayPoint.y}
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
                className={!isPreview && !isLocked ? "cursor-grab active:cursor-grabbing" : ""}
                style={{ cursor: !isPreview && !isLocked ? (dragState.draggedIndex === index ? 'grabbing' : 'grab') : 'default' }}
                onMouseDown={(e) => handleMouseDown(e, index)}
                onTouchStart={(e) => handleMouseDown(e, index)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ 
                  duration: 0.3, 
                  delay: index * 0.1,
                  type: "spring",
                  stiffness: 200,
                  damping: 20
                }}
                whileTap={!isPreview && !isLocked ? { scale: 0.95 } : {}}
              />
            </motion.g>
          )})}
        </svg>
    </motion.div>
  );
}