import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { motion } from 'framer-motion';
import { 
  Trophy, 
  Clock, 
  Target, 
  TrendingUp, 
  Award, 
  Star,
  ArrowLeft,
  Zap,
  BarChart3,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { createPageUrl } from './utils';
import { Link } from 'react-router-dom';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState([]);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      // Récupérer tous les scores du joueur
      const allScores = await base44.entities.GameScore.list('-created_date', 1000);
      const userScores = allScores.filter(score => score.created_by === currentUser.email);

      if (userScores.length === 0) {
        setStats({
          totalGames: 0,
          averageTime: 0,
          averageMoves: 0,
          bestTime: null,
          bestMoves: null,
          favoriteShape: null,
          byDifficulty: {
            facile: { count: 0, avgTime: 0 },
            moyen: { count: 0, avgTime: 0 },
            difficile: { count: 0, avgTime: 0 }
          }
        });
        setLoading(false);
        return;
      }

      // Calculer les statistiques
      const totalGames = userScores.length;
      const totalTime = userScores.reduce((sum, score) => sum + score.time, 0);
      const totalMoves = userScores.reduce((sum, score) => sum + score.moves, 0);
      const averageTime = Math.round(totalTime / totalGames);
      const averageMoves = Math.round(totalMoves / totalGames);
      
      const bestTimeScore = userScores.reduce((best, score) => 
        !best || score.time < best.time ? score : best
      );
      
      const bestMovesScore = userScores.reduce((best, score) => 
        !best || score.moves < best.moves ? score : best
      );

      // Forme la plus jouée
      const shapeCounts = {};
      userScores.forEach(score => {
        shapeCounts[score.shape_type] = (shapeCounts[score.shape_type] || 0) + 1;
      });
      const favoriteShape = Object.entries(shapeCounts).reduce((a, b) => 
        b[1] > a[1] ? b : a
      , ['', 0])[0];

      // Statistiques par difficulté
      const byDifficulty = {
        facile: { count: 0, avgTime: 0, totalTime: 0 },
        moyen: { count: 0, avgTime: 0, totalTime: 0 },
        difficile: { count: 0, avgTime: 0, totalTime: 0 }
      };

      userScores.forEach(score => {
        if (byDifficulty[score.difficulty]) {
          byDifficulty[score.difficulty].count++;
          byDifficulty[score.difficulty].totalTime += score.time;
        }
      });

      Object.keys(byDifficulty).forEach(diff => {
        if (byDifficulty[diff].count > 0) {
          byDifficulty[diff].avgTime = Math.round(
            byDifficulty[diff].totalTime / byDifficulty[diff].count
          );
        }
      });

      setStats({
        totalGames,
        averageTime,
        averageMoves,
        bestTime: bestTimeScore.time,
        bestTimeShape: bestTimeScore.shape_type,
        bestMoves: bestMovesScore.moves,
        bestMovesShape: bestMovesScore.shape_type,
        favoriteShape,
        favoriteShapeCount: shapeCounts[favoriteShape],
        byDifficulty
      });

      // Calculer les badges
      const earnedBadges = [];

      // Badges de progression
      if (totalGames >= 1) earnedBadges.push({ name: 'Première Partie', icon: '🎮', color: 'bg-blue-100 text-blue-800' });
      if (totalGames >= 10) earnedBadges.push({ name: 'Joueur Régulier', icon: '⭐', color: 'bg-purple-100 text-purple-800' });
      if (totalGames >= 25) earnedBadges.push({ name: 'Passionné', icon: '🎯', color: 'bg-indigo-100 text-indigo-800' });
      if (totalGames >= 50) earnedBadges.push({ name: 'Expert', icon: '🏆', color: 'bg-yellow-100 text-yellow-800' });
      if (totalGames >= 100) earnedBadges.push({ name: 'Maître du Jeu', icon: '👑', color: 'bg-orange-100 text-orange-800' });

      // Badges de performance
      if (bestTimeScore.time <= 10) earnedBadges.push({ name: 'Flash', icon: '⚡', color: 'bg-yellow-100 text-yellow-800' });
      if (bestTimeScore.time <= 20) earnedBadges.push({ name: 'Vitesse Éclair', icon: '🚀', color: 'bg-cyan-100 text-cyan-800' });
      if (bestMovesScore.moves <= 10) earnedBadges.push({ name: 'Précision Parfaite', icon: '🎯', color: 'bg-green-100 text-green-800' });

      // Badges de difficulté
      if (byDifficulty.difficile.count >= 1) earnedBadges.push({ name: 'Courageux', icon: '💪', color: 'bg-orange-100 text-orange-800' });
      if (byDifficulty.difficile.count >= 5) earnedBadges.push({ name: 'Aventurier', icon: '🔥', color: 'bg-red-100 text-red-800' });
      if (byDifficulty.difficile.count >= 10) earnedBadges.push({ name: 'Intrépide', icon: '⚔️', color: 'bg-red-200 text-red-900' });

      // Badges thématiques (basés sur les shapes jouées)
      const shapeTypes = {};
      userScores.forEach(score => {
        shapeTypes[score.shape_type] = (shapeTypes[score.shape_type] || 0) + 1;
      });

      if (shapeTypes['Fusée'] >= 3 || shapeTypes['Fusée 2'] >= 3) {
        earnedBadges.push({ name: 'Astronaute', icon: '🚀', color: 'bg-blue-200 text-blue-900' });
      }
      if (shapeTypes['Maison'] >= 5 || shapeTypes['Chateau'] >= 3) {
        earnedBadges.push({ name: 'Architecte', icon: '🏛️', color: 'bg-slate-200 text-slate-900' });
      }
      if (shapeTypes['Papillon'] >= 3) {
        earnedBadges.push({ name: 'Naturaliste', icon: '🦋', color: 'bg-pink-100 text-pink-800' });
      }

      setBadges(earnedBadges);
      setLoading(false);
    } catch (error) {
      console.error('Erreur lors du chargement du profil:', error);
      setLoading(false);
    }
  };

  const handleResetScores = async () => {
    if (!window.confirm('⚠️ ATTENTION : Cette action va effacer TOUS les scores de GameScore et créer des scores de 60 secondes pour tous les dessins. Cette action est IRRÉVERSIBLE. Voulez-vous vraiment continuer ?')) {
      return;
    }

    setIsResetting(true);
    try {
      // 1. Récupérer tous les GameScore pour les supprimer
      const allScores = await base44.entities.GameScore.list('-created_date', 10000);
      
      // 2. Supprimer tous les scores un par un
      for (const score of allScores) {
        await base44.entities.GameScore.delete(score.id);
      }

      // 3. Récupérer tous les dessins CustomShape
      const allShapes = await base44.entities.CustomShape.list('-created_date', 1000);
      
      // 4. Créer un score de 60s pour chaque dessin (facile, moyen, difficile)
      const difficulties = ['facile', 'moyen', 'difficile'];
      const newScores = [];
      
      for (const shape of allShapes) {
        for (const difficulty of difficulties) {
          newScores.push({
            moves: 50,
            time: 60,
            difficulty: difficulty,
            shape_type: shape.name,
            player_name: 'Record à battre'
          });
        }
      }

      // 5. Créer tous les nouveaux scores
      if (newScores.length > 0) {
        await base44.entities.GameScore.bulkCreate(newScores);
      }

      alert(`✅ Réinitialisation terminée ! ${allScores.length} scores supprimés et ${newScores.length} nouveaux scores créés (60s par dessin).`);
      
      // Recharger le profil
      loadProfile();
    } catch (error) {
      console.error('Erreur lors de la réinitialisation:', error);
      alert('❌ Erreur lors de la réinitialisation. Veuillez réessayer.');
    }
    setIsResetting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4 flex items-center justify-center">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-slate-600 mb-4">Vous devez être connecté pour voir votre profil</p>
            <Link to={createPageUrl('DesembrouilleMoi')}>
              <Button className="bg-teal-600 hover:bg-teal-700">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Retour au jeu
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getInitials = () => {
    if (user.full_name) {
      return user.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return user.email[0].toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4">
      <div className="max-w-6xl mx-auto">
        {/* En-tête */}
        <div className="mb-6">
          <Link to={createPageUrl('DesembrouilleMoi')}>
            <Button variant="outline" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Retour au jeu
            </Button>
          </Link>
          
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="bg-gradient-to-r from-teal-500 to-blue-500 text-white">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 border-4 border-white">
                    <AvatarFallback className="bg-teal-700 text-white text-2xl font-bold">
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold mb-1">
                      {user.full_name || 'Joueur'}
                    </h1>
                    <p className="text-teal-100">{user.email}</p>
                    {user.role === 'admin' && (
                      <Badge className="mt-2 bg-yellow-400 text-yellow-900">
                        <Star className="w-3 h-3 mr-1" />
                        Administrateur
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Bouton de réinitialisation - Visible uniquement pour l'admin */}
        {user && user.role === 'admin' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card className="bg-red-50 border-2 border-red-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-800">
                  <Trash2 className="w-5 h-5" />
                  Zone Administrateur
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-red-700 mb-4">
                  ⚠️ Action dangereuse : Efface tous les scores et crée des records de 60s pour tous les dessins
                </p>
                <Button
                  onClick={handleResetScores}
                  disabled={isResetting}
                  variant="destructive"
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  {isResetting ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Réinitialisation en cours...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Réinitialiser tous les scores
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {stats && stats.totalGames === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <Target className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">
                Pas encore de parties jouées
              </h3>
              <p className="text-slate-500 mb-4">
                Commencez à jouer pour voir vos statistiques apparaître ici !
              </p>
              <Link to={createPageUrl('DesembrouilleMoi')}>
                <Button className="bg-teal-600 hover:bg-teal-700">
                  Jouer maintenant
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Statistiques principales */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm">
                  <CardContent className="pt-6 text-center">
                    <Trophy className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                    <div className="text-3xl font-bold text-slate-800">{stats.totalGames}</div>
                    <div className="text-sm text-slate-600">Parties jouées</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm">
                  <CardContent className="pt-6 text-center">
                    <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <div className="text-3xl font-bold text-slate-800">{stats.averageTime}s</div>
                    <div className="text-sm text-slate-600">Temps moyen</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm">
                  <CardContent className="pt-6 text-center">
                    <Target className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <div className="text-3xl font-bold text-slate-800">{stats.averageMoves}</div>
                    <div className="text-sm text-slate-600">Mouvements moyens</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm">
                  <CardContent className="pt-6 text-center">
                    <Zap className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                    <div className="text-3xl font-bold text-slate-800">{stats.bestTime}s</div>
                    <div className="text-sm text-slate-600">Meilleur temps</div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Records personnels */}
            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Award className="w-5 h-5 text-blue-600" />
                      Records personnels
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <div>
                        <div className="text-sm text-slate-600">Meilleur temps</div>
                        <div className="font-semibold text-slate-800">{stats.bestTime}s</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500">sur</div>
                        <div className="text-sm font-medium text-blue-600">{stats.bestTimeShape}</div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <div>
                        <div className="text-sm text-slate-600">Moins de mouvements</div>
                        <div className="font-semibold text-slate-800">{stats.bestMoves}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500">sur</div>
                        <div className="text-sm font-medium text-green-600">{stats.bestMovesShape}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <BarChart3 className="w-5 h-5 text-purple-600" />
                      Par niveau de difficulté
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {['facile', 'moyen', 'difficile'].map((diff) => (
                      <div key={diff} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Badge className="capitalize">{diff}</Badge>
                          <span className="text-sm text-slate-600">
                            {stats.byDifficulty[diff].count} parties
                          </span>
                        </div>
                        {stats.byDifficulty[diff].count > 0 && (
                          <div className="text-sm font-medium text-slate-700">
                            Moy: {stats.byDifficulty[diff].avgTime}s
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Dessin préféré */}
            {stats.favoriteShape && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="mb-6"
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-600" />
                      Dessin préféré
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg">
                      <div>
                        <div className="text-2xl font-bold text-slate-800">{stats.favoriteShape}</div>
                        <div className="text-sm text-slate-600">
                          Joué {stats.favoriteShapeCount} fois
                        </div>
                      </div>
                      <TrendingUp className="w-8 h-8 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Badges */}
            {badges.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-yellow-600" />
                      Badges débloqués ({badges.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {badges.map((badge, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.9 + index * 0.1 }}
                        >
                          <div className={`${badge.color} p-4 rounded-lg text-center`}>
                            <div className="text-3xl mb-2">{badge.icon}</div>
                            <div className="text-sm font-semibold">{badge.name}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}