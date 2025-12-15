import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, Users, Award, Target, Star, Share2, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function VictoryBanner({ moves, time, bestTime, difficulty, precision, onGoToCommunity, onPlayAgain, shapeName, previousRecordHolder, isRotationChallenge, rotationDirection, onRotationChallenge }) {
  const [allBestTimes, setAllBestTimes] = useState({ facile: null, moyen: null, difficile: null });
  const [loadingScores, setLoadingScores] = useState(true);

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

  const handleShare = () => {
    const url = `${window.location.origin}${window.location.pathname}?challenge=${encodeURIComponent(shapeName)}&time=${time}&difficulty=${difficulty}`;
    if (navigator.share) {
      navigator.share({
        title: 'Désembrouille-moi - Défi',
        text: `J'ai résolu "${shapeName}" en ${time}s en mode ${difficulty} ! Peux-tu faire mieux ? 🎯`,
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
              Défi terminé !
            </CardTitle>
            <Trophy className="w-5 h-5 text-yellow-500" />
          </div>
          <div className={`text-base font-semibold ${performance.color}`}>
            {performance.message} {performance.icon}
          </div>
          <div className="flex gap-1 justify-center mt-3">
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2 + i * 0.1, type: 'spring' }}
              >
                <Star 
                  className={`w-7 h-7 ${i <= stars ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
                />
              </motion.div>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0 space-y-4">
          <div className="grid grid-cols-2 gap-4 p-3 bg-white/80 rounded-lg border">
            <div className="text-center">
              <div className="text-xl font-bold text-slate-700">{time}s</div>
              <div className="text-xs text-slate-500">Votre temps</div>
            </div>
            <div className="text-center">
              <div className={`text-xl font-bold ${getPrecisionColor()}`}>{precision}%</div>
              <div className="text-xs text-slate-500">Précision</div>
            </div>
          </div>

          <div className="text-center p-2 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs text-slate-600 flex items-center justify-center gap-2">
              <Target className="w-3 h-3" />
              Seuil requis en <Badge className={`${difficultyColors[difficulty]} text-xs`}>{difficulty}</Badge> : {difficultyThresholds[difficulty]}%
            </div>
          </div>

          {isNewBestTime ? (
            <div className="text-center p-3 bg-green-100 border border-green-200 rounded-lg animate-pulse">
              <div className="font-bold text-green-700 flex items-center justify-center gap-2">
                <Award className="w-5 h-5" />
                Nouveau record !
              </div>
              <p className="text-sm text-green-600">
                {previousRecordHolder ? (
                  <>Tu es plus fort que <span className="font-bold">{previousRecordHolder}</span> !</>
                ) : (
                  <>Meilleur temps en <Badge className={`${difficultyColors[difficulty]} ml-1`}>{difficulty}</Badge> pour ce dessin !</>
                )}
              </p>
            </div>
          ) : (
            <div className="text-center p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-xs text-blue-600 flex items-center justify-center gap-1">
                Meilleur temps en <Badge className={`${difficultyColors[difficulty]} ml-1 text-xs`}>{difficulty}</Badge>
              </div>
              <div className="text-lg font-bold text-blue-800">{bestTime}s</div>
            </div>
          )}

          {/* Records par difficulté */}
          <div className="p-3 bg-white/80 rounded-lg border">
            <div className="text-xs text-slate-600 mb-2 flex items-center justify-center gap-1">
              <Clock className="w-3 h-3" />
              Records pour "{shapeName}"
            </div>
            {loadingScores ? (
              <div className="text-center text-sm text-slate-400">Chargement...</div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {['facile', 'moyen', 'difficile'].map((diff) => (
                  <div 
                    key={diff} 
                    className={`text-center p-2 rounded-lg ${diff === difficulty ? 'ring-2 ring-blue-400' : ''} ${
                      diff === 'facile' ? 'bg-green-50' : diff === 'moyen' ? 'bg-yellow-50' : 'bg-red-50'
                    }`}
                  >
                    <Badge className={`${difficultyColors[diff]} text-xs mb-1`}>{diff}</Badge>
                    <div className={`text-sm font-bold ${
                      diff === 'facile' ? 'text-green-700' : diff === 'moyen' ? 'text-yellow-700' : 'text-red-700'
                    }`}>
                      {allBestTimes[diff] ? `${allBestTimes[diff].time}s` : '-'}
                    </div>
                    {allBestTimes[diff]?.player_name && allBestTimes[diff].player_name !== 'anonyme' && (
                      <div className="text-xs text-slate-500 truncate">{allBestTimes[diff].player_name}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
            </div>

            {!isRotationChallenge && onRotationChallenge && (
            <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-lg">
              <div className="text-center mb-3">
                <div className="text-lg font-bold text-purple-800 mb-1">🎯 BRAVO !</div>
                <div className="text-sm text-purple-700">Maintenant plus difficile, veux-tu refaire le même dessin...</div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => onRotationChallenge('right')}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                >
                  🔄 Tourné 90° à droite
                </Button>
                <Button
                  onClick={() => onRotationChallenge('left')}
                  className="flex-1 bg-pink-600 hover:bg-pink-700"
                >
                  🔄 Tourné 90° à gauche
                </Button>
              </div>
            </div>
            )}

            {isRotationChallenge && (
            <div className="p-3 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-400 rounded-lg text-center">
              <div className="text-lg font-bold text-orange-800 mb-1">
                🏆 Défi Rotation {rotationDirection === 'right' ? '90° Droite' : '90° Gauche'} réussi !
              </div>
              <div className="text-sm text-orange-700">Tu es un vrai champion !</div>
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
            <Button
              onClick={handleShare}
              variant="outline"
              className="border-orange-500 text-orange-600 hover:bg-orange-50"
              size="icon"
            >
              <Share2 className="w-4 h-4" />
            </Button>
            </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}