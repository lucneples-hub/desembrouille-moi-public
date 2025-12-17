import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Save, 
  Eye, 
  EyeOff, 
  Link, 
  Unlink,
  ArrowLeft,
  Lightbulb,
  Undo2,
  HardDrive,
  Droplet
} from 'lucide-react';
import LocalShapesManager from './LocalShapesManager';

export default function ShapeCreator({ onBack, onPlayLocalShape, isOffline }) {
  const [points, setPoints] = useState([]);
  const [connections, setConnections] = useState([]);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [connectingMode, setConnectingMode] = useState(false);
  const [fillMode, setFillMode] = useState(false);
  const [filledAreas, setFilledAreas] = useState([]);
  const [shapeName, setShapeName] = useState('');
  const [difficulty, setDifficulty] = useState('moyen');
  const [instructions, setInstructions] = useState('');
  const [showConnections, setShowConnections] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [localShapes, setLocalShapes] = useState([]);
  const [editingLocalIndex, setEditingLocalIndex] = useState(null);
  const [backgroundImage, setBackgroundImage] = useState(null);
  const fileInputRef = useRef(null);

  // Charger les dessins locaux au démarrage
  React.useEffect(() => {
    const saved = localStorage.getItem('myLocalShapes');
    if (saved) {
      setLocalShapes(JSON.parse(saved));
    }
  }, []);

  const saveLocalShapes = (shapes) => {
    localStorage.setItem('myLocalShapes', JSON.stringify(shapes));
    setLocalShapes(shapes);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBackgroundImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearBackgroundImage = () => {
    setBackgroundImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const saveShapeLocally = () => {
    if (!validateShape()) return;
    
    const newShape = {
      id: `local-${Date.now()}`,
      name: shapeName.trim(),
      points: points,
      filledAreas: filledAreas,
      difficulty: difficulty,
      instructions: instructions.trim() || undefined,
      created_date: new Date().toISOString()
    };

    if (editingLocalIndex !== null) {
      // Mise à jour d'un dessin existant
      const updatedShapes = [...localShapes];
      updatedShapes[editingLocalIndex] = { ...newShape, id: localShapes[editingLocalIndex].id };
      saveLocalShapes(updatedShapes);
      setEditingLocalIndex(null);
      alert('Dessin mis à jour localement !');
    } else {
      // Nouveau dessin
      saveLocalShapes([...localShapes, newShape]);
      alert('Dessin sauvegardé localement dans votre navigateur !');
    }

    // Réinitialiser le formulaire
    setPoints([]);
    setShapeName('');
    setInstructions('');
    setSelectedPoint(null);
    setConnectingMode(false);
    setHistory([]);
    clearBackgroundImage();
    };

  const editLocalShape = (index) => {
    const shape = localShapes[index];
    setPoints(shape.points);
    setFilledAreas(shape.filledAreas || []);
    setShapeName(shape.name);
    setDifficulty(shape.difficulty || 'moyen');
    setInstructions(shape.instructions || '');
    setEditingLocalIndex(index);
    setHistory([]);
  };

  const playLocalShape = (shape) => {
    if (onPlayLocalShape) {
      onPlayLocalShape({
        ...shape,
        creator_name: 'Moi',
        is_approved: true,
        plays_count: 0
      }, shape.difficulty || 'moyen');
    }
  };

  const svgRef = useRef(null);

  const saveToHistory = (currentPoints) => {
    setHistory(prev => [...prev, JSON.parse(JSON.stringify(currentPoints))]);
  };

  const undo = () => {
    if (history.length === 0) return;
    const previousState = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setPoints(previousState);
    setSelectedPoint(null);
    setConnectingMode(false);
  };

  const handleCanvasClick = (e) => {
    if (fillMode) {
      handleFillClick(e);
    } else {
      addPoint(e);
    }
  };

  const addPoint = useCallback((e) => {
    if (isPreviewMode || connectingMode || fillMode || points.length >= 25) return;
    
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // S'assurer que le point est dans les limites du carré
    const constrainedX = Math.max(15, Math.min(385, x));
    const constrainedY = Math.max(15, Math.min(385, y));
    
    const newPoint = {
      x: constrainedX,
      y: constrainedY,
      connections: [],
      curveTypes: {} // {targetIndex: 'convex' | 'concave' | null}
    };
    
    saveToHistory(points);
    setPoints(prev => [...prev, newPoint]);
  }, [isPreviewMode, connectingMode, fillMode, points]);

  const isPointInPolygon = (point, polygon) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      
      const intersect = ((yi > point.y) !== (yj > point.y))
        && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const findClosedPaths = () => {
    const paths = [];
    const visited = new Set();
    
    // Pour chaque point, on essaie de trouver des cycles en suivant les connexions dans l'ordre géométrique
    for (let startIdx = 0; startIdx < points.length; startIdx++) {
      const startPoint = points[startIdx];
      if (!startPoint.connections || startPoint.connections.length < 2) continue;
      
      // Pour chaque voisin du point de départ
      for (const firstNeighbor of startPoint.connections) {
        const path = [startIdx, firstNeighbor];
        const usedEdges = new Set([`${startIdx}-${firstNeighbor}`]);
        
        let current = firstNeighbor;
        let previous = startIdx;
        let foundCycle = false;
        
        // Suivre le chemin en choisissant toujours le voisin le plus à droite (angle le plus grand)
        while (path.length < 15) {
          const currentPoint = points[current];
          if (!currentPoint.connections || currentPoint.connections.length === 0) break;
          
          // Calculer l'angle de chaque voisin par rapport à la direction précédente
          const prevVector = {
            x: currentPoint.x - points[previous].x,
            y: currentPoint.y - points[previous].y
          };
          
          let bestNext = null;
          let bestAngle = -Infinity;
          
          for (const neighbor of currentPoint.connections) {
            if (neighbor === previous) continue;
            const edgeKey = `${Math.min(current, neighbor)}-${Math.max(current, neighbor)}`;
            if (usedEdges.has(edgeKey) && neighbor !== startIdx) continue;
            
            const nextVector = {
              x: points[neighbor].x - currentPoint.x,
              y: points[neighbor].y - currentPoint.y
            };
            
            // Calculer l'angle entre les deux vecteurs (sens horaire)
            const angle = Math.atan2(nextVector.y, nextVector.x) - Math.atan2(prevVector.y, prevVector.x);
            const normalizedAngle = ((angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            
            if (normalizedAngle > bestAngle) {
              bestAngle = normalizedAngle;
              bestNext = neighbor;
            }
          }
          
          if (bestNext === null) break;
          
          if (bestNext === startIdx && path.length >= 3) {
            foundCycle = true;
            break;
          }
          
          const edgeKey = `${Math.min(current, bestNext)}-${Math.max(current, bestNext)}`;
          usedEdges.add(edgeKey);
          path.push(bestNext);
          previous = current;
          current = bestNext;
        }
        
        if (foundCycle) {
          const pathKey = [...path].sort().join(',');
          if (!visited.has(pathKey)) {
            visited.add(pathKey);
            paths.push(path);
          }
        }
      }
    }
    
    return paths;
  };

  const handleFillClick = (e) => {
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const clickPoint = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    
    const closedPaths = findClosedPaths();
    
    for (const path of closedPaths) {
      const polygon = path.map(idx => points[idx]);
      if (isPointInPolygon(clickPoint, polygon)) {
        const pathKey = path.join(',');
        const existingIndex = filledAreas.findIndex(area => area.path.join(',') === pathKey);
        
        if (existingIndex >= 0) {
          setFilledAreas(prev => prev.filter((_, i) => i !== existingIndex));
        } else {
          setFilledAreas(prev => [...prev, { path, color: '#94a3b8' }]);
        }
        return;
      }
    }
  };

  const removePoint = (index) => {
    saveToHistory(points);
    // Supprimer toutes les connexions vers ce point
    setPoints(prev => prev.map((point, i) => ({
      ...point,
      connections: point.connections.filter(conn => conn !== index)
        .map(conn => conn > index ? conn - 1 : conn)
    })).filter((_, i) => i !== index));
    
    // Mettre à jour les indices des points connectés si nécessaire
    setPoints(prev => prev.map(point => ({
      ...point,
      connections: point.connections.map(conn => {
        if (conn > index) return conn - 1;
        return conn;
      })
    })));

    setSelectedPoint(null);
  };

  const handlePointClick = (e, index) => {
    e.stopPropagation();
    
    if (connectingMode) {
      if (selectedPoint !== null && selectedPoint !== index) {
        // Créer une connexion bidirectionnelle
        saveToHistory(points);
        setPoints(prev => prev.map((point, i) => {
          if (i === selectedPoint && !point.connections.includes(index)) {
            return { 
              ...point, 
              connections: [...point.connections, index],
              curveTypes: { ...point.curveTypes }
            };
          }
          if (i === index && !point.connections.includes(selectedPoint)) {
            return { 
              ...point, 
              connections: [...point.connections, selectedPoint],
              curveTypes: { ...point.curveTypes }
            };
          }
          return point;
        }));
        setSelectedPoint(null);
        setConnectingMode(false);
      } else {
        setSelectedPoint(index);
      }
    } else {
      // Cliquer sur un point active le mode connexion
      setSelectedPoint(index);
      setConnectingMode(true);
    }
  };

  const removeConnection = (pointIndex, connectionIndex) => {
    saveToHistory(points);
    const connectedPoint = points[pointIndex].connections[connectionIndex];
    
    setPoints(prev => prev.map((point, i) => {
      if (i === pointIndex) {
        const newCurveTypes = { ...point.curveTypes };
        delete newCurveTypes[connectedPoint];
        return {
          ...point,
          connections: point.connections.filter((_, j) => j !== connectionIndex),
          curveTypes: newCurveTypes
        };
      }
      if (i === connectedPoint) {
        const newCurveTypes = { ...point.curveTypes };
        delete newCurveTypes[pointIndex];
        return {
          ...point,
          connections: point.connections.filter(conn => conn !== pointIndex),
          curveTypes: newCurveTypes
        };
      }
      return point;
    }));
  };



  const validateShape = () => {
    if (points.length < 3) return false;
    if (!shapeName.trim()) return false;
    
    // Vérifier qu'il y a au moins une connexion
    const hasConnections = points.some(point => point.connections.length > 0);
    return hasConnections;
  };

  const saveShape = async () => {
    if (!validateShape()) return;
    
    setIsSaving(true);
    try {
      let creatorName = 'Joueur';
      try {
        const user = await base44.auth.me();
        creatorName = user.full_name || user.email;
      } catch (error) {
        // Utilisateur non connecté, utiliser le nom par défaut
      }
      
      await base44.entities.CustomShape.create({
        name: shapeName.trim(),
        points: points,
        filledAreas: filledAreas,
        difficulty: difficulty,
        instructions: instructions.trim() || undefined,
        creator_name: creatorName,
        is_approved: true,
        plays_count: 0
      });
      
      // Réinitialiser le formulaire
      setPoints([]);
      setFilledAreas([]);
      setShapeName('');
      setInstructions('');
      setSelectedPoint(null);
      setConnectingMode(false);
      setFillMode(false);
      setHistory([]);
      clearBackgroundImage();

      alert('Votre dessin a été sauvegardé ! Il est maintenant disponible pour tous les joueurs.');
      } catch (error) {
      alert('Erreur lors de la sauvegarde. Veuillez réessayer.');
      }
      setIsSaving(false);
      };

  return (
    <div className="space-y-6">
      <div className="relative text-center mb-6">
        <Button variant="outline" size="icon" onClick={onBack} className="absolute left-0 top-1/2 -translate-y-1/2">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="text-2xl font-bold text-slate-800">Mode Création</h2>
        <p className="text-slate-600">Créez vos propres dessins</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Zone de dessin */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-center items-center gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setShowConnections(!showConnections)}
                >
                  {showConnections ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </Button>
                <Button
                  variant={isPreviewMode ? "default" : "outline"}
                  size="lg"
                  onClick={() => setIsPreviewMode(!isPreviewMode)}
                >
                  {isPreviewMode ? 'Édition' : 'Aperçu'}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => fileInputRef.current?.click()}
                  title="Charger une image de référence"
                >
                  <span className="text-2xl">📷</span>
                </Button>
                {backgroundImage && (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={clearBackgroundImage}
                    title="Retirer l'image"
                  >
                    ❌
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex justify-center"
              >
                <svg
                  ref={svgRef}
                  width="400"
                  height="400"
                  className="border-2 border-slate-300 rounded-xl bg-orange-200 shadow-inner cursor-crosshair"
                  onClick={handleCanvasClick}
                  >
                  {/* Image de fond */}
                  {backgroundImage && (
                    <image
                      href={backgroundImage}
                      x="0"
                      y="0"
                      width="400"
                      height="400"
                      opacity="0.5"
                      preserveAspectRatio="xMidYMid slice"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Quadrillage 20x20 pour faciliter le positionnement */}
                  <g className="pointer-events-none">
                    {/* Lignes verticales */}
                    {Array.from({ length: 21 }, (_, i) => (
                      <line
                        key={`v-${i}`}
                        x1={i * 20}
                        y1={0}
                        x2={i * 20}
                        y2={400}
                        stroke="#78350f"
                        strokeWidth="1.5"
                        opacity="0.8"
                      />
                    ))}
                    {/* Lignes horizontales */}
                    {Array.from({ length: 21 }, (_, i) => (
                      <line
                        key={`h-${i}`}
                        x1={0}
                        y1={i * 20}
                        x2={400}
                        y2={i * 20}
                        stroke="#78350f"
                        strokeWidth="1.5"
                        opacity="0.8"
                      />
                    ))}
                  </g>

                  {/* Zones remplies */}
                  {filledAreas.map((area, areaIndex) => {
                    const pathPoints = area.path.map(idx => points[idx]);
                    const pathD = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
                    return (
                      <path
                        key={`fill-${areaIndex}`}
                        d={pathD}
                        fill={area.color}
                        opacity="0.6"
                        className="pointer-events-none"
                      />
                    );
                  })}

                  {/* Lignes de connexion */}
                  <AnimatePresence>
                    {showConnections && points.map((point, index) => 
                      point.connections && point.connections.map(connectedIndex => {
                        const targetPoint = points[connectedIndex];
                        if (!targetPoint || index > connectedIndex) return null; // Draw only once per pair
                        
                        return (
                          <motion.line
                            key={`${index}-${connectedIndex}`}
                            x1={point.x}
                            y1={point.y}
                            x2={targetPoint.x}
                            y2={targetPoint.y}
                            stroke={isPreviewMode ? "#60a5fa" : "#475569"}
                            strokeWidth={isPreviewMode ? "3" : "2"}
                            strokeLinecap="round"
                            initial={{ opacity: 0, pathLength: 0 }}
                            animate={{ opacity: 1, pathLength: 1 }}
                            exit={{ opacity: 0, pathLength: 0 }}
                            transition={{ duration: 0.3 }}
                          />
                        );
                      })
                    )}
                  </AnimatePresence>
                  
                  {/* Points */}
                  <AnimatePresence>
                    {points.map((point, index) => (
                      <motion.g key={index}>
                        <motion.circle
                          cx={point.x}
                          cy={point.y}
                          r={isPreviewMode ? "8" : "12"}
                          fill={
                            selectedPoint === index 
                              ? "#ef4444" 
                              : connectingMode && selectedPoint !== null 
                                ? "#f59e0b" 
                                : isPreviewMode 
                                  ? "#60a5fa"
                                  : "#f8fafc"
                          }
                          stroke={
                            selectedPoint === index 
                              ? "#dc2626" 
                              : isPreviewMode 
                                ? "#3b82f6"
                                : "#60a5fa"
                          }
                          strokeWidth="3"
                          className={!isPreviewMode ? "cursor-pointer hover:fill-blue-100" : ""}
                          onClick={(e) => handlePointClick(e, index)}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          transition={{ type: "spring", stiffness: 200 }}
                          whileHover={!isPreviewMode ? { scale: 1.1 } : {}}
                          whileTap={!isPreviewMode ? { scale: 0.95 } : {}}
                        />
                        {!isPreviewMode && (
                          <motion.text
                            x={point.x}
                            y={point.y + 25}
                            textAnchor="middle"
                            fontSize="12"
                            fill="#475569"
                            className="pointer-events-none font-medium"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                          >
                            {index + 1}
                          </motion.text>
                        )}
                      </motion.g>
                    ))}
                  </AnimatePresence>
                </svg>
              </motion.div>
              
              {!isPreviewMode && (
                <div className="mt-4 text-center">
                  <div className="flex justify-center gap-4 mb-2">
                    <Button
                      variant={connectingMode ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setConnectingMode(!connectingMode);
                        setFillMode(false);
                      }}
                      disabled={points.length < 2}
                    >
                      <Link className="w-4 h-4 mr-2" />
                      {connectingMode ? 'Arrêter connexion' : 'Connecter points'}
                    </Button>

                    <Button
                      variant={fillMode ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setFillMode(!fillMode);
                        setConnectingMode(false);
                      }}
                      disabled={points.length < 3}
                      className={fillMode ? "bg-blue-600 hover:bg-blue-700" : ""}
                    >
                      <Droplet className="w-4 h-4 mr-2" />
                      Remplir
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={undo}
                      disabled={history.length === 0}
                      title="Annuler"
                    >
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPoints([]);
                        setSelectedPoint(null);
                        setConnectingMode(false);
                      }}
                      disabled={points.length === 0}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Tout effacer
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500">
                    {connectingMode 
                      ? "Cliquez sur deux points pour les connecter" 
                      : fillMode
                        ? "Cliquez dans une zone fermée pour la remplir/vider"
                        : points.length >= 25
                          ? "Maximum 25 points atteint"
                          : `Cliquez pour ajouter des points (${points.length}/25)`}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Panneau de contrôle */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-500" />
                Instructions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <div>• Cliquez sur le canvas pour ajouter des points</div>
              <div>• Utilisez "Connecter points" pour relier les points</div>
              <div>• Utilisez "Remplir" pour griser des zones fermées</div>
              <div>• Minimum 3 points et au moins 1 connexion</div>
              <div>• Utilisez "Aperçu" pour voir le résultat final</div>
            </CardContent>
          </Card>

{selectedPoint !== null && !isPreviewMode && (
            <Card>
              <CardHeader>
                <CardTitle>Point {selectedPoint + 1}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Position:</span>
                  <span className="text-sm font-mono">
                    ({points[selectedPoint] ? Math.round(points[selectedPoint].x) : ''}, {points[selectedPoint] ? Math.round(points[selectedPoint].y) : ''})
                  </span>
                </div>
                
                <div>
                  <div className="text-sm mb-2">Connexions:</div>
                  <div className="space-y-1">
                    {points[selectedPoint] && points[selectedPoint].connections && points[selectedPoint].connections.map((conn, idx) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="text-sm">Point {conn + 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeConnection(selectedPoint, idx)}
                          className="h-6 w-6"
                        >
                          <Unlink className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                    {(!points[selectedPoint] || !points[selectedPoint].connections || points[selectedPoint].connections.length === 0) && (
                      <div className="text-xs text-slate-500">Aucune connexion</div>
                    )}
                  </div>
                </div>
                
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => removePoint(selectedPoint)}
                  className="w-full"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Supprimer ce point
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Sauvegarder le dessin</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shapeName">Nom du dessin</Label>
                <Input
                  id="shapeName"
                  value={shapeName}
                  onChange={(e) => setShapeName(e.target.value)}
                  placeholder="Ex: Maison rigolote"
                  maxLength={50}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulté suggérée</Label>
                <Select value={difficulty} onValueChange={setDifficulty}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="facile">Facile</SelectItem>
                    <SelectItem value="moyen">Moyen</SelectItem>
                    <SelectItem value="difficile">Difficile</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructions">Consigne (optionnel)</Label>
                <Input
                  id="instructions"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Consigne ici"
                  maxLength={200}
                />
                <p className="text-xs text-slate-500">
                  Indice qui s'affichera pendant le jeu
                </p>
              </div>
              
              <Button
                onClick={saveShape}
                disabled={!validateShape() || isSaving}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Sauvegarde...' : 'Sauvegarder'}
              </Button>
              
              {!validateShape() && (
                <div className="text-xs text-orange-600">
                  {points.length < 3 && "Minimum 3 points requis. "}
                  {!shapeName.trim() && "Nom du dessin requis. "}
                  {points.length >= 3 && shapeName.trim() && !points.some(p => p.connections.length > 0) && "Au moins une connexion requise."}
                </div>
              )}

              <div className="border-t pt-4 mt-4">
                <Button
                  onClick={saveShapeLocally}
                  disabled={!validateShape()}
                  variant="outline"
                  className="w-full border-blue-500 text-blue-600 hover:bg-blue-50"
                >
                  <HardDrive className="w-4 h-4 mr-2" />
                  {editingLocalIndex !== null ? 'Mettre à jour localement' : 'Sauvegarder localement'}
                </Button>
                <p className="text-xs text-slate-500 mt-2 text-center">
                  Sauvegarde dans votre navigateur (hors-ligne)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Section Mes dessins locaux */}
          <LocalShapesManager
            localShapes={localShapes}
            onSaveLocalShapes={saveLocalShapes}
            onPlayShape={playLocalShape}
            onEditShape={editLocalShape}
            isOffline={isOffline}
          />
        </div>
      </div>
    </div>
  );
}