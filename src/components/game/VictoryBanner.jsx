import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, Users, Award, Target, Star, Share2, Clock, ThumbsUp, ThumbsDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function VictoryBanner({ moves, time, bestTime, difficulty, precision, onGoToCommunity, onPlayAgain, shapeName, previousRecordHolder, isRotationChallenge, rotationDirection, onRotationChallenge, playerName, shapeId }) {
  const [allBestTimes, setAllBestTimes] = useState({ facile: null, moyen: null, difficile: null });
  const [loadingScores, setLoadingScores] = useState(true);
  const [hasLiked, setHasLiked] = useState(null);

  useEffect(() => {
    const loadAllBestTimes = async () => {
      try {
        const scores = await base44.entities.GameScore.filter({ shape_type: shapeName });
        const validScores = scores.filter(s => s.time <= 60);
        
        const bestByDifficulty = { facile: null, moyen: null, difficile: null };
        validScores.forEach(score => {
          if (!bestByDifficulty[score.difficulty] || score.time < bestByDifficulty[score.difficulty].time) {
            bestByDifficulty[score.difficulty] = score;
          }
        });
        
        setAllBestTimes(bestByDifficulty);
      } catch (error) {
        // Silently fail
      }
      setLoadingScores(false);
    };
    
    if (shapeName) {
      loadAllBestTimes();
    }
  }, [shapeName]);
  const getPerformanceMessage = () => {
    if (time <= 15) return { message: "Incroyable rapidité !", color: "text-blue-600", icon: "⚡" };
    if (time <= 30) return { message: "Très rapide !", color: "text-purple-600", icon: "🚀" };
    if (time <= 45) return { message: "Bon temps !", color: "text-green-600", icon: "👍" };
    return { message: "Bravo !", color: "text-orange-600", icon: "💪" };
  };

  const performance = getPerformanceMessage();
  const isNewBestTime = bestTime === null || time < bestTime;

  // Calcul des étoiles (1-3) basé sur le temps
  const getStars = () => {
    const thresholds = {
      facile: { gold: 15, silver: 25, bronze: 40 },
      moyen: { gold: 20, silver: 35, bronze: 50 },
      difficile: { gold: 30, silver: 45, bronze: 60 }
    };
    const t = thresholds[difficulty] || thresholds.facile;
    if (time <= t.gold) return 3;
    if (time <= t.silver) return 2;
    if (time <= t.bronze) return 1;
    return 0;
  };

  const stars = getStars();

  const handleLike = async (isLike) => {
    if (!shapeId) return;
    setHasLiked(isLike);
    
    try {
      const shape = await base44.entities.CustomShape.filter({ id: shapeId });
      if (shape && shape[0]) {
        const currentShape = shape[0];
        const updates = {
          likes_count: (currentShape.likes_count || 0) + (isLike ? 1 : 0),
          dislikes_count: (currentShape.dislikes_count || 0) + (isLike ? 0 : 1)
        };
        await base44.entities.CustomShape.update(shapeId, updates);
      }
    } catch (error) {
      // Silently fail
    }
  };

  const handleShare = () => {
    const gameUrl = window.location.origin.includes('modal.host') 
      ? 'https://desembrouille-moi.base44.app' 
      : window.location.origin;
    const sender = playerName || 'Un ami';
    const url = `${gameUrl}?challenge=${encodeURIComponent(shapeName)}&time=${time}&difficulty=${difficulty}&sender=${encodeURIComponent(sender)}`;
    const text = `${sender} a réalisé le dessin "${shapeName}" en ${time}s en mode ${difficulty} ! Dis-moi si tu as fait mieux 🎯`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Désembrouille-moi - Défi',
        text: text,
        url: url
      }).catch(() => {
        navigator.clipboard.writeText(url);
        alert('Lien copié dans le presse-papier !');
      });
    } else {
      navigator.clipboard.writeText(url);
      alert('Lien copié dans le presse-papier !');
    }
  };

  const difficultyColors = {
    facile: "bg-green-100 text-green-800",
    moyen: "bg-yellow-100 text-yellow-800",
    difficile: "bg-red-100 text-red-800"
  };

  const difficultyThresholds = {
    facile: 96,
    moyen: 97,
    difficile: 98
  };

  // Note: Ces seuils sont maintenant configurables par l'admin
  // mais nous gardons ces valeurs par défaut pour l'affichage

  const getPrecisionColor = () => {
    if (precision >= 99) return "text-green-600";
    if (precision >= 98) return "text-blue-600";
    if (precision >= 97) return "text-purple-600";
    return "text-orange-600";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5, type: 'spring' }}
      className="my-4"
    >
      <Card className="bg-transparent border-0 shadow-none">
        <CardHeader className="text-center p-0 mb-4">
          <div className="flex justify-center items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <CardTitle className="text-xl font-bold text-slate-800">
              Défi terminé en {time}s !
            </CardTitle>
            <Trophy className="w-5 h-5 text-yellow-500" />
            <Button
              onClick={handleShare}
              variant="outline"
              className="border-orange-500 text-orange-600 hover:bg-orange-50"
              size="icon"
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          {!isRotationChallenge && onRotationChallenge && (
            <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-lg">
              <div className="text-center mb-3">
                <div className="text-lg font-bold text-purple-800 mb-1">🎯 BRAVO !</div>
                <div className="text-sm text-purple-700">Maintenant plus difficile, veux-tu refaire le même dessin tourné...</div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => onRotationChallenge('left')}
                  className="flex-1 bg-pink-600 hover:bg-pink-700"
                >
                  🔄 90° à gauche
                </Button>
                <Button
                  onClick={() => onRotationChallenge('right')}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                >
                  🔄 90° à droite
                </Button>
              </div>
            </div>
            )}

            {isRotationChallenge && (
            <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-400 rounded-lg">
              <div className="text-center mb-3">
                <div className="text-lg font-bold text-orange-800 mb-1">
                  🏆 Défi Rotation {rotationDirection === 'right' ? '90° Droite' : '90° Gauche'} réussi !
                </div>
                <div className="text-sm text-orange-700">Tu es un vrai champion ! Maintenant essaie l'autre rotation...</div>
              </div>
              <Button
                onClick={() => onRotationChallenge(rotationDirection === 'right' ? 'left' : 'right')}
                className="w-full bg-orange-600 hover:bg-orange-700"
              >
                🔄 90° à {rotationDirection === 'right' ? 'gauche' : 'droite'}
              </Button>
            </div>
            )}

            {hasLiked === null && (
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg">
                <div className="text-center mb-3">
                  <div className="text-base font-semibold text-blue-800">Tu as aimé ce dessin ?</div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleLike(true)}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    J'aime
                  </Button>
                  <Button
                    onClick={() => handleLike(false)}
                    variant="outline"
                    className="flex-1 border-red-500 text-red-600 hover:bg-red-50"
                  >
                    <ThumbsDown className="w-4 h-4 mr-2" />
                    Pas top
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={onPlayAgain}
              className="flex-1"
            >
              Rejouer
            </Button>
            <Button
              onClick={onGoToCommunity}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              Autres dessins
              <Users className="w-4 h-4 ml-2" />
            </Button>
            </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}