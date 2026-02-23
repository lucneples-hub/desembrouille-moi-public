import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import { Pencil, Play, Eye, Trash2, WifiOff, Target } from 'lucide-react';
import ShapeLeaderboard from './ShapeLeaderboard';
import ShapeComments from './ShapeComments';
import { motion, AnimatePresence } from 'framer-motion';

export default function CommunityShapes({ onEditShape, onShapeSelect, loadBestScores, fallbackShapes, isOffline }) {
  const [shapes, setShapes] = useState([]);
  const [filteredShapes, setFilteredShapes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [playerDifficulty, setPlayerDifficulty] = useState('facile');
  const [previewShape, setPreviewShape] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [editingThreshold, setEditingThreshold] = useState(null);
  const [editingName, setEditingName] = useState(null);
  const [nameValue, setNameValue] = useState("");
  const [thresholdValue, setThresholdValue] = useState(96);

  useEffect(() => {
    loadInitialData();
  }, [isOffline]);

  useEffect(() => {
    let filtered = [...shapes]; // Créer une copie pour ne pas modifier le tableau original

    if (searchTerm) {
      filtered = filtered.filter(shape =>
        shape.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (shape.creator_name && shape.creator_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Trier les dessins : ceux correspondant à la difficulté sélectionnée en premier
    filtered.sort((a, b) => {
      const aDiffMatch = a.suggested_difficulty === playerDifficulty;
      const bDiffMatch = b.suggested_difficulty === playerDifficulty;
      
      if (aDiffMatch && !bDiffMatch) return -1;
      if (!aDiffMatch && bDiffMatch) return 1;
      return 0;
    });
    
    setFilteredShapes(filtered);
  }, [shapes, searchTerm, playerDifficulty]);

  const loadInitialData = async () => {
    setLoading(true);
    if (isOffline) {
        const localShapes = [...JSON.parse(localStorage.getItem("myLocalShapes") || "[]"), ...JSON.parse(localStorage.getItem("communityShapes") || "[]")];
      setShapes([...localShapes, ...fallbackShapes]);
        setUserRole(localStorage.getItem('adminMode') === 'true' ? 'admin' : 'user');
        setLoading(false);
        return;
    }

    try {
      const [allShapes, user] = await Promise.all([
        base44.entities.CustomShape.list('-plays_count'),
        base44.auth.me().catch(() => null)
      ]);
      
      const approvedShapes = allShapes.filter(shape => shape.is_approved === true);
      const localShapes = [...JSON.parse(localStorage.getItem("myLocalShapes") || "[]"), ...JSON.parse(localStorage.getItem("communityShapes") || "[]")];
      setShapes([...localShapes, ...approvedShapes]);

      const adminMode = localStorage.getItem('adminMode') === 'true';
      setUserRole(adminMode ? 'admin' : 'user');
    } catch (error) {
      const localShapes = [...JSON.parse(localStorage.getItem("myLocalShapes") || "[]"), ...JSON.parse(localStorage.getItem("communityShapes") || "[]")];
      setShapes([...localShapes, ...fallbackShapes]);
      setUserRole(localStorage.getItem('adminMode') === 'true' ? 'admin' : 'user');
    }
    setLoading(false);
  };
  
  const handleDifficultyChange = async (shapeId, difficulty) => {
    if (isOffline) return;
    try {
      const updateShapes = (arr) => arr.map(s => s.id === shapeId ? {...s, suggested_difficulty: difficulty} : s);
      const community = JSON.parse(localStorage.getItem('communityShapes') || '[]');
      localStorage.setItem('communityShapes', JSON.stringify(updateShapes(community)));
      const local = JSON.parse(localStorage.getItem('myLocalShapes') || '[]');
      localStorage.setItem('myLocalShapes', JSON.stringify(updateShapes(local)));
      setShapes(prev => updateShapes(prev));
    } catch (error) {
      alert("La mise à jour a échoué. Veuillez réessayer.");
    }
  };

  const handleDeleteShape = async (shapeId) => {
    if (isOffline) return;
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce dessin définitivement ? Cette action est irréversible.')) {
      try {
        const community = JSON.parse(localStorage.getItem('communityShapes') || '[]');
        localStorage.setItem('communityShapes', JSON.stringify(community.filter(s => s.id !== shapeId)));
        const local = JSON.parse(localStorage.getItem('myLocalShapes') || '[]');
        localStorage.setItem('myLocalShapes', JSON.stringify(local.filter(s => s.id !== shapeId)));
        setShapes(prev => prev.filter(s => s.id !== shapeId));
        setShapes(prev => prev.filter(s => s.id !== shapeId));
        if (previewShape && previewShape.id === shapeId) {
          setPreviewShape(null);
        }
      } catch (error) {
        console.error('Erreur de suppression:', error);
        alert(`La suppression a échoué: ${error.message || 'Erreur inconnue'}`);
      }
    }
  };

  const handleThresholdChange = async (shapeId, newThreshold) => {
    if (isOffline) return;
    try {
      await base44.entities.CustomShape.update(shapeId, {
        threshold: newThreshold
      });
      setShapes(prev => prev.map(shape =>
        shape.id === shapeId ? { ...shape, threshold: newThreshold } : shape
      ));
      setEditingThreshold(null);
    } catch (error) {
      alert("La mise à jour du seuil a échoué.");
    }
  };

  const handlePlayShape = async (shape) => {
    // Récupérer le shape mis à jour depuis l'état pour avoir le threshold correct
    const updatedShape = shapes.find(s => s.id === shape.id) || shape;
    
    if (isOffline) {
      onShapeSelect(updatedShape, playerDifficulty);
      return;
    }
    try {
      await base44.entities.CustomShape.update(updatedShape.id, {
        plays_count: (updatedShape.plays_count || 0) + 1
      });
      onShapeSelect(updatedShape, playerDifficulty); 
    } catch (error) {
      onShapeSelect(updatedShape, playerDifficulty);
    }
  };

  const renderShapePreview = (shape, size = 120) => (
    <svg width={size} height={size} viewBox="0 0 400 400" className="border border-slate-200 rounded-lg bg-slate-100">
      {shape.filledAreas && shape.filledAreas.map((area, areaIndex) => {
        const pathPoints = area.path.map(idx => shape.points[idx]);
        if (!pathPoints.every(p => p)) return null;
        const pathD = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
        return (
          <path
            key={`fill-${areaIndex}`}
            d={pathD}
            fill={area.color || '#94a3b8'}
            opacity="0.6"
          />
        );
      })}
      {shape.points.map((point, index) =>
        point.connections && point.connections.map(connectedIndex => {
          if (index > connectedIndex) return null;
          const targetPoint = shape.points[connectedIndex];
          if (!targetPoint) return null;
          
          const curveType = point.curveTypes?.[connectedIndex];
          
          if (curveType === 'convex' || curveType === 'concave') {
            const midX = (point.x + targetPoint.x) / 2;
            const midY = (point.y + targetPoint.y) / 2;
            const dx = targetPoint.x - point.x;
            const dy = targetPoint.y - point.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const offset = distance * 0.3;
            const perpX = -dy / distance;
            const perpY = dx / distance;
            const direction = curveType === 'convex' ? 1 : -1;
            const controlX = midX + perpX * offset * direction;
            const controlY = midY + perpY * offset * direction;
            
            return (
              <path
                key={`${index}-${connectedIndex}`}
                d={`M ${point.x} ${point.y} Q ${controlX} ${controlY} ${targetPoint.x} ${targetPoint.y}`}
                stroke="#3b82f6"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
              />
            );
          }
          
          return (
            <line key={`${index}-${connectedIndex}`} x1={point.x} y1={point.y} x2={targetPoint.x} y2={targetPoint.y}
              stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
          );
        })
      )}
      {shape.points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r="10" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="3" />
      ))}
    </svg>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="relative text-center mb-4">
          <p className="text-slate-600">Chargement...</p>
        </div>
        <div className="grid gap-4">
          {Array(6).fill(0).map((_, i) => (<div key={i} className="animate-pulse"><div className="h-32 bg-slate-200 rounded-lg"></div></div>))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {isOffline && (
        <Card className="bg-yellow-100 border-yellow-300">
          <CardContent className="pt-6 text-center text-yellow-800">
            <div className="flex justify-center items-center gap-2">
              <WifiOff className="w-5 h-5"/>
              <p className="font-semibold">Mode hors-ligne activé</p>
            </div>
            <p className="text-sm mt-1">Les dessins de la communauté ne sont pas disponibles. Les scores ne seront pas sauvegardés.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-center">
            {['facile', 'moyen', 'difficile'].map((difficulty) => (
              <div key={difficulty}>
                <Button
                  variant={playerDifficulty === difficulty ? 'default' : 'outline'}
                  onClick={() => setPlayerDifficulty(difficulty)}
                  className={`w-full capitalize ${playerDifficulty === difficulty ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-teal-600 text-teal-700 hover:bg-teal-50'}`}
                >
                  {difficulty}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>



      <div className="grid grid-cols-2 gap-4" key={playerDifficulty}>
        <>
          {userRole && filteredShapes.map((shape) => (
            <div key={shape.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} layout>
              <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col h-full">
                <CardContent className="p-3 flex flex-col items-center text-center flex-1">
                  <div className="mb-2">{renderShapePreview(shape, 80)}</div>
                  <div className="flex-1 flex flex-col justify-center">
                    {editingName === shape.id ? (<input autoFocus className="text-sm border rounded px-1 w-full" value={nameValue} onChange={e => setNameValue(e.target.value)} onBlur={() => { const c = JSON.parse(localStorage.getItem("communityShapes")||"[]"); localStorage.setItem("communityShapes",JSON.stringify(c.map(s=>s.id===shape.id?{...s,name:nameValue}:s))); setShapes(prev=>prev.map(s=>s.id===shape.id?{...s,name:nameValue}:s)); setEditingName(null); }} onKeyDown={e=>e.key==="Enter"&&e.target.blur()} />) : (<h3 className="text-base font-semibold text-slate-800 leading-tight line-clamp-2" onClick={() => userRole==="admin" && (setEditingName(shape.id), setNameValue(shape.name))} style={{cursor: userRole==="admin" ? "pointer" : "default"}}>{shape.name}</h3>)}
                    <div className="text-xs text-slate-500 mt-1">par {shape.creator_name}</div>
                  </div>
                  {userRole === 'admin' && (
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-center gap-1">
                        {['facile', 'moyen', 'difficile'].map(d => (
                          <Button
                            key={d}
                            size="sm"
                            variant={shape.suggested_difficulty === d ? 'default' : 'outline'}
                            onClick={() => handleDifficultyChange(shape.id, d)}
                            className={`h-6 w-8 text-xs rounded-full ${
                              shape.suggested_difficulty === d
                                ? 'bg-indigo-600 hover:bg-indigo-700'
                                : 'border-slate-300'
                            }`}
                            disabled={isOffline}
                          >
                            {d.charAt(0).toUpperCase()}
                          </Button>
                        ))}
                      </div>
                      {editingThreshold === shape.id ? (
                        <div className="flex justify-center items-center gap-1">
                          <Input
                            type="number"
                            min="90"
                            max="99"
                            value={thresholdValue}
                            onChange={(e) => setThresholdValue(Math.min(99, Math.max(90, parseInt(e.target.value) || 90)))}
                            className="h-6 text-xs w-12 text-center p-1"
                          />
                          <span className="text-xs">%</span>
                          <Button
                            size="sm"
                            className="h-6 text-xs px-2"
                            onClick={() => handleThresholdChange(shape.id, thresholdValue)}
                          >
                            ✓
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-xs px-2"
                            onClick={() => setEditingThreshold(null)}
                          >
                            ✕
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-xs w-full"
                          onClick={() => {
                            setEditingThreshold(shape.id);
                            setThresholdValue(shape.threshold || 96);
                          }}
                        >
                          <Target className="w-3 h-3 mr-1" />
                          {shape.threshold || 96}%
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
                <div className="p-2 border-t bg-slate-50 flex justify-center items-center gap-2">
                   <Button size="sm" onClick={() => handlePlayShape(shape)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-xs">
                     <Play className="w-4 h-4 mr-1" />
                     Jouer - {shape.suggested_difficulty ? shape.suggested_difficulty.charAt(0).toUpperCase() + shape.suggested_difficulty.slice(1) : 'Moyen'}
                   </Button>
                   <Button size="sm" variant="outline" onClick={() => setPreviewShape(shape)} className="h-8 w-8 p-0">
                     <Eye className="w-4 h-4" />
                   </Button>
                   {userRole === 'admin' && (<><Button variant="outline" size="icon" onClick={() => onEditShape(shape)} className="h-8 w-8 text-blue-600 border-blue-300"><Pencil className="w-4 h-4" /></Button><Button variant="destructive" size="icon" onClick={() => handleDeleteShape(shape.id)} className="h-8 w-8"><Trash2 className="w-4 h-4" /></Button></>)}
                </div>
              </Card>
            </div>
          ))}
        </>
      </div>

      {filteredShapes.length === 0 && !loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-slate-500">
              {shapes.length === 0 ? "Aucun dessin n'a encore été créé. Soyez le premier !" : "Aucun dessin ne correspond à vos critères."}
            </div>
            {shapes.length === 0 && (
              <Button className="mt-4 bg-blue-600 hover:bg-blue-700">Créer le premier dessin</Button>
            )}
          </CardContent>
        </Card>
      )}

      {previewShape && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>{previewShape.name}</CardTitle>
              <div className="text-sm text-slate-600">Par {previewShape.creator_name}</div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center">
                <svg width="300" height="300" viewBox="0 0 400 400" className="border-2 border-slate-200 rounded-lg bg-slate-100">
                  {previewShape.filledAreas && previewShape.filledAreas.map((area, areaIndex) => {
                    const pathPoints = area.path.map(idx => previewShape.points[idx]);
                    if (!pathPoints.every(p => p)) return null;
                    const pathD = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
                    return (
                      <path
                        key={`fill-${areaIndex}`}
                        d={pathD}
                        fill={area.color || '#94a3b8'}
                        opacity="0.6"
                      />
                    );
                  })}
                  {previewShape.points.map((point, index) =>
                    point.connections && point.connections.map(connectedIndex => {
                      if (index > connectedIndex) return null;
                      const targetPoint = previewShape.points[connectedIndex];
                      if (!targetPoint) return null;

                      const curveType = point.curveTypes?.[connectedIndex];

                      if (curveType === 'convex' || curveType === 'concave') {
                        const midX = (point.x + targetPoint.x) / 2;
                        const midY = (point.y + targetPoint.y) / 2;
                        const dx = targetPoint.x - point.x;
                        const dy = targetPoint.y - point.y;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        const offset = distance * 0.3;
                        const perpX = -dy / distance;
                        const perpY = dx / distance;
                        const direction = curveType === 'convex' ? 1 : -1;
                        const controlX = midX + perpX * offset * direction;
                        const controlY = midY + perpY * offset * direction;

                        return (
                          <path
                            key={`${index}-${connectedIndex}`}
                            d={`M ${point.x} ${point.y} Q ${controlX} ${controlY} ${targetPoint.x} ${targetPoint.y}`}
                            stroke="#3b82f6"
                            strokeWidth="3"
                            fill="none"
                            strokeLinecap="round"
                          />
                        );
                      }

                      return (
                        <line key={`${index}-${connectedIndex}`} x1={point.x} y1={point.y} x2={targetPoint.x} y2={targetPoint.y}
                          stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
                      );
                    })
                  )}
                  {previewShape.points.map((point, index) => (
                    <circle key={index} cx={point.x} cy={point.y} r="8" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="3" />
                  ))}
                </svg>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setPreviewShape(null)} className="flex-1">Fermer</Button>
                <Button onClick={() => { setPreviewShape(null); handlePlayShape(previewShape); }} className="flex-1 bg-blue-600 hover:bg-blue-700">
                  <Play className="w-4 h-4 mr-1" />Jouer
                </Button>
              </div>
              
              <ShapeLeaderboard shapeName={previewShape.name} isOffline={isOffline} />
              <ShapeComments shapeName={previewShape.name} isOffline={isOffline} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}