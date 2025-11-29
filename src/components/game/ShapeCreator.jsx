import React, { useState, useRef, useCallback } from 'react';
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
  Play,
  Pencil,
  FolderOpen
} from 'lucide-react';

export default function ShapeCreator({ onBack, onPlayLocalShape }) {
  const [points, setPoints] = useState([]);
  const [connections, setConnections] = useState([]);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [connectingMode, setConnectingMode] = useState(false);
  const [shapeName, setShapeName] = useState('');
  const [difficulty, setDifficulty] = useState('moyen');
  const [showConnections, setShowConnections] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [localShapes, setLocalShapes] = useState([]);
  const [showLocalShapes, setShowLocalShapes] = useState(false);
  const [editingLocalIndex, setEditingLocalIndex] = useState(null);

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

  const saveShapeLocally = () => {
    if (!validateShape()) return;
    
    const newShape = {
      id: `local-${Date.now()}`,
      name: shapeName.trim(),
      points: points,
      difficulty: difficulty,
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
    setSelectedPoint(null);
    setConnectingMode(false);
    setHistory([]);
  };

  const deleteLocalShape = (index) => {
    if (!confirm('Supprimer ce dessin local ?')) return;
    const updatedShapes = localShapes.filter((_, i) => i !== index);
    saveLocalShapes(updatedShapes);
  };

  const editLocalShape = (index) => {
    const shape = localShapes[index];
    setPoints(shape.points);
    setShapeName(shape.name);
    setDifficulty(shape.difficulty);
    setEditingLocalIndex(index);
    setShowLocalShapes(false);
    setHistory([]);
  };

  const playLocalShape = (shape) => {
    if (onPlayLocalShape) {
      onPlayLocalShape({
        ...shape,
        creator_name: 'Moi',
        is_approved: true,
        plays_count: 0
      }, shape.difficulty);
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

  const addPoint = useCallback((e) => {
    if (isPreviewMode || connectingMode) return;
    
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
      connections: []
    };
    
    saveToHistory(points);
    setPoints(prev => [...prev, newPoint]);
  }, [isPreviewMode, connectingMode, points]);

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
            return { ...point, connections: [...point.connections, index] };
          }
          if (i === index && !point.connections.includes(selectedPoint)) {
            return { ...point, connections: [...point.connections, selectedPoint] };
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
        return {
          ...point,
          connections: point.connections.filter((_, j) => j !== connectionIndex)
        };
      }
      if (i === connectedPoint) {
        return {
          ...point,
          connections: point.connections.filter(conn => conn !== pointIndex)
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
      const user = await base44.auth.me();
      await base44.entities.CustomShape.create({
        name: shapeName.trim(),
        points: points,
        difficulty: difficulty,
        creator_name: user.full_name || user.email,
        is_approved: true,
        plays_count: 0
      });
      
      // Réinitialiser le formulaire
      setPoints([]);
      setShapeName('');
      setSelectedPoint(null);
      setConnectingMode(false);
      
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
        <p className="text-slate-600">Créez vos propres dessins à faire deviner</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Zone de dessin */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  Canvas de création
                  <Badge variant="outline">{points.length} points</Badge>
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowConnections(!showConnections)}
                  >
                    {showConnections ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant={isPreviewMode ? "default" : "outline"}
                    size="sm"
                    onClick={() => setIsPreviewMode(!isPreviewMode)}
                  >
                    {isPreviewMode ? 'Édition' : 'Aperçu'}
                  </Button>
                </div>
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
                  onClick={addPoint}
                >
                  {/* Quadrillage 20x20 pour faciliter le positionnement */}
                  {!isPreviewMode && (
                    <g className="pointer-events-none">
                      {/* Lignes verticales */}
                      {Array.from({ length: 21 }, (_, i) => (
                        <line
                          key={`v-${i}`}
                          x1={i * 20}
                          y1={0}
                          x2={i * 20}
                          y2={400}
                          stroke="#78716c"
                          strokeWidth="0.5"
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
                          stroke="#78716c"
                          strokeWidth="0.5"
                        />
                      ))}
                    </g>
                  )}

                  {/* Lignes de connexion */}
                  <AnimatePresence>
                    {showConnections && points.map((point, index) => 
                      point.connections && point.connections.map(connectedIndex => {
                        const targetPoint = points[connectedIndex];
                        if (!targetPoint) return null;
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
                      onClick={() => setConnectingMode(!connectingMode)}
                      disabled={points.length < 2}
                    >
                      <Link className="w-4 h-4 mr-2" />
                      {connectingMode ? 'Arrêter connexion' : 'Connecter points'}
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
                      : "Cliquez pour ajouter des points"}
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
          <Card>
            <CardHeader className="cursor-pointer" onClick={() => setShowLocalShapes(!showLocalShapes)}>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-blue-500" />
                  Mes dessins ({localShapes.length})
                </div>
                <Badge variant="outline">{showLocalShapes ? '▲' : '▼'}</Badge>
              </CardTitle>
            </CardHeader>
            {showLocalShapes && (
              <CardContent className="space-y-3 max-h-64 overflow-y-auto">
                {localShapes.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">
                    Aucun dessin sauvegardé localement
                  </p>
                ) : (
                  localShapes.map((shape, index) => (
                    <div key={shape.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{shape.name}</div>
                        <div className="text-xs text-slate-500">
                          {shape.points.length} points • {shape.difficulty}
                        </div>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-green-600 hover:bg-green-50"
                          onClick={() => playLocalShape(shape)}
                          title="Jouer"
                        >
                          <Play className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                          onClick={() => editLocalShape(index)}
                          title="Modifier"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-600 hover:bg-red-50"
                          onClick={() => deleteLocalShape(index)}
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}