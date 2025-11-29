import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, Search, Play, Eye, Users, Trash2, BarChart, Settings, WifiOff, Trophy, MessageCircle } from 'lucide-react';
import ShapeLeaderboard from './ShapeLeaderboard';
import ShapeComments from './ShapeComments';
import { motion, AnimatePresence } from 'framer-motion';

const getDifficultyDescription = (tolerance) => `Précision requise : ${Math.round(tolerance * 100)}% de tolérance.`;
const capitalize = (s) => s && s.charAt(0).toUpperCase() + s.slice(1);

export default function CommunityShapes({ onShapeSelect, tolerances, onTolerancesChange, loadBestScores, fallbackShapes, isOffline }) {
  const [shapes, setShapes] = useState([]);
  const [filteredShapes, setFilteredShapes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [playerDifficulty, setPlayerDifficulty] = useState('facile');
  const [previewShape, setPreviewShape] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);

  const filterShapes = useCallback(() => {
    let filtered = shapes;

    if (searchTerm) {
      filtered = filtered.filter(shape =>
        shape.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (shape.creator_name && shape.creator_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Le filtre par difficulté suggérée a été enlevé
    setFilteredShapes(filtered);
  }, [shapes, searchTerm]);

  useEffect(() => {
    loadInitialData();
  }, [isOffline]);

  useEffect(() => {
    filterShapes();
  }, [filterShapes]);

  const loadInitialData = async () => {
    setLoading(true);
    // --- MODE DE SECOURS ---
    if (isOffline) {
        setShapes(fallbackShapes);
        setUserRole('user'); // En mode hors-ligne, tout le monde est un simple utilisateur
        setLoading(false);
        return;
    }

    try {
      const [allShapes, user] = await Promise.all([
        base44.entities.CustomShape.list('-plays_count'),
        // This line already handles non-logged-in users by catching errors
        // from User.me() and returning null, preventing a fatal error.
        base44.auth.me().catch(() => null)
      ]);
      
      const approvedShapes = allShapes.filter(shape => shape.is_approved === true);
      setShapes(approvedShapes);

      if (user) {
        setUserRole(user.role);
      } else {
        setUserRole('user'); // Explicitly set role for non-logged-in users
      }
    } catch (error) {
      // Passage en mode dégradé sans message d'erreur visible
      setShapes(fallbackShapes); // Charge les dessins de secours en cas d'erreur
      setUserRole('user');
    }
    setLoading(false);
  };
  
  const handleDifficultyChange = async (shapeId, difficulty) => {
    if (isOffline) return; // Ne pas autoriser la modification de difficulté en mode hors-ligne
    try {
      await base44.entities.CustomShape.update(shapeId, { suggested_difficulty: difficulty });
      setShapes(prevShapes => 
        prevShapes.map(shape => 
          shape.id === shapeId ? { ...shape, suggested_difficulty: difficulty } : shape
        )
      );
    } catch (error) {
      // Gestion silencieuse - la mise à jour a échoué mais l'interface continue de fonctionner
      alert("La mise à jour a échoué. Veuillez réessayer.");
    }
  };

  const handleDeleteShape = async (shapeId) => {
    if (isOffline) return; // Ne pas autoriser la suppression en mode hors-ligne
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce dessin définitivement ? Cette action est irréversible.')) {
      try {
        await base44.entities.CustomShape.delete(shapeId);
        setShapes(prev => prev.filter(s => s.id !== shapeId));
      } catch (error) {
        // Gestion silencieuse
        alert("La suppression a échoué. Veuillez réessayer.");
      }
    }
  };

  const handlePlayShape = async (shape) => {
    if (isOffline) {
      onShapeSelect(shape, playerDifficulty);
      return;
    }
    try {
      await base44.entities.CustomShape.update(shape.id, {
        plays_count: (shape.plays_count || 0) + 1
      });
      onShapeSelect(shape, playerDifficulty); 
    } catch (error) {
      // Gestion silencieuse de l'erreur - le compteur ne sera pas mis à jour mais le jeu continue
      onShapeSelect(shape, playerDifficulty);
    }
  };

  const renderShapePreview = (shape, size = 120) => (
    <svg width={size} height={size} viewBox="0 0 400 400" className="border border-slate-200 rounded-lg bg-slate-100">
      {shape.points.map((point, index) =>
        point.connections && point.connections.map(connectedIndex => (
          <line key={`${index}-${connectedIndex}`} x1={point.x} y1={point.y} x2={(shape.points[connectedIndex] && shape.points[connectedIndex].x) || 0} y2={(shape.points[connectedIndex] && shape.points[connectedIndex].y) || 0}
            stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
        ))
      )}
      {shape.points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r="10" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="3" />
      ))}
    </svg>
  );

  const handleToleranceChange = (difficulty, value) => {
    if (isOffline) return; // Ne pas autoriser la modification de tolérance en mode hors-ligne
    const numericValue = parseFloat(value);
    if (!isNaN(numericValue) && numericValue >= 0 && numericValue <= 100) {
      const newTolerances = { ...tolerances, [difficulty]: numericValue / 100 };
      onTolerancesChange(newTolerances); // Appelle la fonction parent pour sauvegarder
    }
  };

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
      
      {/* --- BANDEAU MODE DE SECOURS --- */}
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
                <div className="mt-2">
                  {userRole === 'admin' ? (
                    <div className="flex items-center gap-2 justify-center">
                       <Input
                        id={`tolerance-${difficulty}`}
                        type="number"
                        value={Math.round(tolerances[difficulty] * 100)}
                        onChange={(e) => handleToleranceChange(difficulty, e.target.value)}
                        className="text-center w-20"
                        disabled={isOffline}
                      />
                      <span>%</span>
                    </div>
                  ) : (
                    <Badge variant="secondary" className="text-sm">
                      {Math.round(tolerances[difficulty] * 100)}%
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500 mt-4 text-center transition-all duration-300">
            Niveau sélectionné : <span className="font-bold capitalize">{playerDifficulty}</span> - {getDifficultyDescription(tolerances[playerDifficulty])}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="flex-1">
            <Input placeholder="Rechercher par nom ou créateur..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <AnimatePresence>
          {userRole && filteredShapes.map((shape) => (
            <motion.div key={shape.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} layout>
              <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 flex flex-col h-full">
                <CardContent className="p-3 flex flex-col items-center text-center flex-1">
                  <div className="mb-2">{renderShapePreview(shape, 80)}</div>
                  <div className="flex-1 flex flex-col justify-center">
                    <h3 className="text-base font-semibold text-slate-800 leading-tight line-clamp-2">{shape.name}</h3>
                    <div className="text-xs text-slate-500 mt-1">par {shape.creator_name}</div>
                  </div>
                  {userRole === 'admin' && (
                    <div className="flex justify-center gap-1 mt-2">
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
                  )}
                </CardContent>
                <div className="p-2 border-t bg-slate-50 flex justify-center items-center gap-2">
                   <Button size="sm" onClick={() => handlePlayShape(shape)} className="flex-1 bg-blue-600 hover:bg-blue-700">
                     <Play className="w-4 h-4 mr-1" />
                     Jouer
                   </Button>
                   <Button size="sm" variant="outline" onClick={() => setPreviewShape(shape)} className="h-8 w-8 p-0">
                     <Eye className="w-4 h-4" />
                   </Button>
                   {userRole === 'admin' && (
                      <Button variant="destructive" size="icon" onClick={() => handleDeleteShape(shape.id)} className="h-8 w-8" disabled={isOffline}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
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
                  {previewShape.points.map((point, index) =>
                    point.connections && point.connections.map(connectedIndex => (
                      <line key={`${index}-${connectedIndex}`} x1={point.x} y1={point.y} x2={(previewShape.points[connectedIndex] && previewShape.points[connectedIndex].x) || 0} y2={(previewShape.points[connectedIndex] && previewShape.points[connectedIndex].y) || 0}
                        stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
                    ))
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
              
              {/* Classement des meilleurs temps */}
              <ShapeLeaderboard shapeName={previewShape.name} isOffline={isOffline} />
              
              {/* Commentaires */}
              <ShapeComments shapeName={previewShape.name} isOffline={isOffline} />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}