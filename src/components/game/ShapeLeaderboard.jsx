import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Clock, Medal } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ShapeLeaderboard({ shapeName, isOffline }) {
  const [scores, setScores] = useState({ facile: [], moyen: [], difficile: [] });
  const [loading, setLoading] = useState(true);
  const [selectedDifficulty, setSelectedDifficulty] = useState('facile');

  useEffect(() => {
    if (shapeName && !isOffline) {
      loadScores();
    } else {
      setLoading(false);
    }
  }, [shapeName, isOffline]);

  const loadScores = async () => {
    try {
      const allScores = await base44.entities.GameScore.filter({ shape_type: shapeName });
      const validScores = allScores.filter(s => s.time <= 60);
      
      const grouped = {
        facile: validScores.filter(s => s.difficulty === 'facile').sort((a, b) => a.time - b.time).slice(0, 5),
        moyen: validScores.filter(s => s.difficulty === 'moyen').sort((a, b) => a.time - b.time).slice(0, 5),
        difficile: validScores.filter(s => s.difficulty === 'difficile').sort((a, b) => a.time - b.time).slice(0, 5)
      };
      
      setScores(grouped);
    } catch (error) {
      console.error('Erreur chargement scores:', error);
    }
    setLoading(false);
  };

  const difficultyColors = {
    facile: "bg-green-100 text-green-800 border-green-300",
    moyen: "bg-yellow-100 text-yellow-800 border-yellow-300",
    difficile: "bg-red-100 text-red-800 border-red-300"
  };

  const getMedalColor = (index) => {
    if (index === 0) return "text-yellow-500";
    if (index === 1) return "text-gray-400";
    if (index === 2) return "text-amber-600";
    return "text-slate-400";
  };

  if (isOffline) {
    return (
      <Card className="mt-4 bg-slate-50">
        <CardContent className="py-4 text-center text-slate-500 text-sm">
          Classement non disponible hors-ligne
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="w-4 h-4 text-yellow-500" />
          Meilleurs temps
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Sélecteur de difficulté */}
        <div className="flex gap-1">
          {['facile', 'moyen', 'difficile'].map((diff) => (
            <button
              key={diff}
              onClick={() => setSelectedDifficulty(diff)}
              className={`flex-1 px-2 py-1 text-xs rounded-md border transition-all ${
                selectedDifficulty === diff 
                  ? difficultyColors[diff] + ' border-2 font-bold'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center text-slate-500 py-4">Chargement...</div>
        ) : scores[selectedDifficulty].length === 0 ? (
          <div className="text-center text-slate-500 py-4 text-sm">
            Aucun record en {selectedDifficulty}
          </div>
        ) : (
          <div className="space-y-2">
            {scores[selectedDifficulty].map((score, index) => (
              <motion.div
                key={score.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center justify-between p-2 rounded-lg ${
                  index === 0 ? 'bg-yellow-50 border border-yellow-200' : 'bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  {index < 3 ? (
                    <Medal className={`w-5 h-5 ${getMedalColor(index)}`} />
                  ) : (
                    <span className="w-5 text-center text-sm text-slate-400">{index + 1}</span>
                  )}
                  <span className="text-sm font-medium truncate max-w-[100px]">
                    {score.player_name || 'Anonyme'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-blue-500" />
                  <span className="font-bold text-slate-700">{score.time}s</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}