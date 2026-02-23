import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle }
  from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Play, RotateCcw, Trophy, Clock, Target, Users, Eye, User, Share2, X, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from './utils';

import GameCanvas from '../components/game/GameCanvas';
import GameTimer from '../components/game/GameTimer';
import VictoryBanner from '../components/game/VictoryBanner';
import ShapeCreator from '../components/game/ShapeCreator';
import CommunityShapes from '../components/game/CommunityShapes';
import MobileOptimizations from '../components/game/MobileOptimizations';
import { areShapesIsomorphic, calculateShapeSimilarity } from '../components/game/shapeUtils';

// --- MODE DE SECOURS ---
// Dessins par défaut intégrés au code si la base de données est inaccessible
const FALLBACK_SHAPES = [
  // === FACILES (5) ===
  {
    id: 'fallback-fusee',
    name: 'Fusée',
    points: [
      { x: 195, y: 27, connections: [2, 1] },
      { x: 157, y: 79, connections: [0, 3] },
      { x: 236, y: 82, connections: [0, 4] },
      { x: 161, y: 272, connections: [1, 6] },
      { x: 242, y: 274, connections: [2, 5] },
      { x: 316, y: 350, connections: [4, 7] },
      { x: 115, y: 354, connections: [3, 7] },
      { x: 203, y: 315, connections: [6, 5] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'facile'
  },
  {
    id: 'fallback-papillon',
    name: 'Papillon',
    points: [
      { x: 199, y: 208, connections: [1, 2, 3, 4, 7, 8, 9] },
      { x: 51, y: 45, connections: [5, 0] },
      { x: 354, y: 37, connections: [0, 6] },
      { x: 358, y: 354, connections: [0, 6] },
      { x: 50, y: 355, connections: [5, 0] },
      { x: 91, y: 203, connections: [4, 1] },
      { x: 311, y: 207, connections: [3, 2] },
      { x: 184, y: 117, connections: [0, 8] },
      { x: 217, y: 115, connections: [7, 0] },
      { x: 204, y: 319, connections: [0] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'facile'
  },
  {
    id: 'fallback-1carre4triangles',
    name: '1 carré 4 triangles',
    points: [
      { x: 75, y: 121, connections: [1, 5, 2] },
      { x: 198, y: 124, connections: [0, 4, 2, 3] },
      { x: 138, y: 27, connections: [1, 3, 0] },
      { x: 277, y: 22, connections: [2, 1] },
      { x: 204, y: 238, connections: [5, 1, 6, 7] },
      { x: 79, y: 241, connections: [4, 0, 6] },
      { x: 142, y: 348, connections: [4, 7, 5] },
      { x: 291, y: 351, connections: [4, 6] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'facile'
  },
  {
    id: 'fallback-3triangles1exagone',
    name: '3 Triangles 1 exagone',
    points: [
      { x: 367, y: 30, connections: [1, 2] },
      { x: 152, y: 28, connections: [0, 3, 4] },
      { x: 261, y: 205, connections: [0, 3, 8] },
      { x: 216, y: 142, connections: [2, 1, 5] },
      { x: 84, y: 140, connections: [5, 1, 6] },
      { x: 174, y: 141, connections: [3, 4, 6] },
      { x: 131, y: 205, connections: [5, 4, 7] },
      { x: 177, y: 251, connections: [8, 6] },
      { x: 223, y: 252, connections: [2, 7] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'facile'
  },
  {
    id: 'fallback-2fleches',
    name: '2 flèches',
    points: [
      { x: 354.5, y: 27, connections: [1, 2] },
      { x: 172.5, y: 179, connections: [3, 0] },
      { x: 266.5, y: 182, connections: [0, 3] },
      { x: 347.5, y: 351, connections: [1, 2] },
      { x: 15, y: 198, connections: [7, 5] },
      { x: 176.5, y: 24, connections: [4, 6] },
      { x: 125.5, y: 198, connections: [5, 7] },
      { x: 198.5, y: 384, connections: [4, 6] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'facile'
  },
  
  // === MOYENS (5) ===
  {
    id: 'fallback-maison',
    name: 'Maison',
    points: [
      { x: 352, y: 367, connections: [5, 3] },
      { x: 37, y: 365, connections: [4, 2] },
      { x: 161, y: 369, connections: [1, 7] },
      { x: 250, y: 368, connections: [0, 8] },
      { x: 44, y: 110, connections: [6, 5, 1] },
      { x: 355, y: 111, connections: [6, 4, 0] },
      { x: 201, y: 17, connections: [5, 4] },
      { x: 165, y: 241, connections: [8, 2] },
      { x: 252, y: 241, connections: [3, 7] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'moyen'
  },
  {
    id: 'fallback-voilier',
    name: 'Voilier',
    points: [
      { x: 21, y: 298, connections: [1, 3] },
      { x: 120, y: 375, connections: [2, 0] },
      { x: 312, y: 376, connections: [1, 3] },
      { x: 377, y: 293, connections: [2, 0] },
      { x: 203, y: 293, connections: [5, 7] },
      { x: 196, y: 17, connections: [4, 7, 6] },
      { x: 54, y: 267, connections: [5, 8] },
      { x: 353, y: 209, connections: [4, 5] },
      { x: 205, y: 263, connections: [6] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'moyen'
  },
  {
    id: 'fallback-fusee2',
    name: 'Fusée 2',
    points: [
      { x: 196, y: 23, connections: [2, 1] },
      { x: 150, y: 86, connections: [0, 8, 4, 2] },
      { x: 247, y: 91, connections: [0, 9, 3, 1] },
      { x: 257, y: 283, connections: [6, 9, 2, 4] },
      { x: 151, y: 286, connections: [5, 8, 1, 3] },
      { x: 97, y: 368, connections: [7, 4] },
      { x: 332, y: 372, connections: [7, 3] },
      { x: 212, y: 330, connections: [6, 5] },
      { x: 252, y: 186, connections: [4, 1] },
      { x: 147, y: 186, connections: [3, 2] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'moyen'
  },
  {
    id: 'fallback-ferme',
    name: 'Ferme',
    points: [
      { x: 381, y: 289, connections: [2, 5] },
      { x: 22, y: 285, connections: [2, 4] },
      { x: 201, y: 286, connections: [1, 0, 5, 4] },
      { x: 205, y: 123, connections: [4, 5] },
      { x: 127, y: 195, connections: [1, 3, 2] },
      { x: 287, y: 198, connections: [3, 0, 2] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'moyen'
  },
  {
    id: 'fallback-flocon',
    name: 'Flocon',
    points: [
      { x: 202, y: 201, connections: [10, 9, 2, 1, 8, 7, 19, 20] },
      { x: 200, y: 29, connections: [0] },
      { x: 204, y: 369, connections: [0] },
      { x: 347, y: 48, connections: [8] },
      { x: 48, y: 359, connections: [10] },
      { x: 353, y: 364, connections: [9] },
      { x: 40, y: 35, connections: [7] },
      { x: 119, y: 115, connections: [0, 6, 14, 13] },
      { x: 280, y: 127, connections: [0, 3, 12, 11] },
      { x: 280, y: 286, connections: [0, 5, 15, 16] },
      { x: 118, y: 282, connections: [0, 4, 17, 18] },
      { x: 354, y: 129, connections: [8] },
      { x: 277, y: 38, connections: [8] },
      { x: 123, y: 34, connections: [7] },
      { x: 40, y: 126, connections: [7] },
      { x: 281, y: 373, connections: [9] },
      { x: 358, y: 280, connections: [9] },
      { x: 125, y: 363, connections: [10] },
      { x: 44, y: 273, connections: [10] },
      { x: 95, y: 198, connections: [0] },
      { x: 312, y: 200, connections: [0] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'moyen'
  },
  
  // === DIFFICILES (5) ===
  {
    id: 'fallback-chateau',
    name: 'Chateau',
    points: [
      { x: 42, y: 353, connections: [8, 3] },
      { x: 348, y: 356, connections: [9, 2] },
      { x: 352, y: 125, connections: [1, 6, 5] },
      { x: 39, y: 121, connections: [0, 4, 7] },
      { x: 135, y: 123, connections: [3, 7, 13] },
      { x: 264, y: 126, connections: [6, 2, 14] },
      { x: 314, y: 64, connections: [5, 2] },
      { x: 92, y: 62, connections: [3, 4] },
      { x: 138, y: 355, connections: [0, 11] },
      { x: 269, y: 358, connections: [10, 1] },
      { x: 272, y: 304, connections: [12, 9] },
      { x: 141, y: 302, connections: [8, 12] },
      { x: 209, y: 265, connections: [11, 10] },
      { x: 186, y: 125, connections: [16, 4, 14] },
      { x: 229, y: 125, connections: [15, 5, 13] },
      { x: 235, y: 213, connections: [16, 14] },
      { x: 189, y: 214, connections: [15, 13] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'difficile'
  },
  {
    id: 'fallback-porte2tours',
    name: 'Porte entre 2 Tours',
    points: [
      { x: 369, y: 356, connections: [5, 10] },
      { x: 40, y: 355, connections: [9, 4] },
      { x: 160, y: 356, connections: [4, 7, 3] },
      { x: 254, y: 357, connections: [5, 6, 2] },
      { x: 99, y: 385, connections: [1, 2] },
      { x: 311, y: 385, connections: [3, 0] },
      { x: 258, y: 291, connections: [3, 8, 12] },
      { x: 163, y: 291, connections: [8, 2, 11] },
      { x: 212, y: 251, connections: [6, 7] },
      { x: 40, y: 137, connections: [1, 13, 11] },
      { x: 371, y: 137, connections: [0, 14, 12] },
      { x: 159, y: 137, connections: [13, 12, 9, 7] },
      { x: 264, y: 140, connections: [11, 14, 10, 6] },
      { x: 100, y: 16, connections: [9, 11] },
      { x: 320, y: 18, connections: [12, 10] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'difficile'
  },
  {
    id: 'fallback-mailles',
    name: 'Mailles',
    points: [
      { x: 36, y: 358, connections: [1, 8] },
      { x: 93, y: 235, connections: [0, 2, 7, 8] },
      { x: 173, y: 160, connections: [1, 3, 6, 7] },
      { x: 264, y: 108, connections: [2, 4, 5, 6] },
      { x: 377, y: 67, connections: [3, 5] },
      { x: 363, y: 162, connections: [4, 3, 11] },
      { x: 270, y: 208, connections: [3, 2, 10, 11] },
      { x: 189, y: 259, connections: [2, 1, 9, 10] },
      { x: 123, y: 323, connections: [1, 0, 9] },
      { x: 223, y: 337, connections: [8, 7, 13] },
      { x: 283, y: 290, connections: [7, 6, 12, 13] },
      { x: 343, y: 237, connections: [6, 5, 12] },
      { x: 365, y: 315, connections: [11, 10, 14] },
      { x: 312, y: 370, connections: [10, 9, 14] },
      { x: 385, y: 384, connections: [12, 13] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'difficile'
  },
  {
    id: 'fallback-pyramide',
    name: 'Pyramide',
    points: [
      { x: 372, y: 367, connections: [1, 6] },
      { x: 271, y: 367, connections: [2, 0, 6, 5] },
      { x: 180, y: 367, connections: [3, 1, 5, 4] },
      { x: 87, y: 367, connections: [4, 2] },
      { x: 139, y: 304, connections: [3, 2, 8] },
      { x: 230, y: 304, connections: [1, 2, 8, 7] },
      { x: 324, y: 304, connections: [0, 1, 7] },
      { x: 278, y: 241, connections: [5, 6, 9] },
      { x: 187, y: 237, connections: [4, 5, 9] },
      { x: 239, y: 177, connections: [7, 8] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'difficile'
  },
  {
    id: 'fallback-maisontordue',
    name: 'Maison tordue',
    points: [
      { x: 313.5, y: 380, connections: [3, 7] },
      { x: 65.5, y: 379, connections: [2, 8] },
      { x: 15.5, y: 208, connections: [1, 5] },
      { x: 381.5, y: 208, connections: [4, 0] },
      { x: 338.5, y: 99, connections: [5, 6, 3] },
      { x: 63.5, y: 101, connections: [2, 4, 6] },
      { x: 282.5, y: 21, connections: [4, 5] },
      { x: 247.5, y: 380, connections: [10, 0] },
      { x: 129.5, y: 379, connections: [1, 9] },
      { x: 107.5, y: 298, connections: [8, 11] },
      { x: 271.5, y: 300, connections: [11, 7] },
      { x: 188.5, y: 233, connections: [9, 10] },
      { x: 143.5, y: 127, connections: [13, 15] },
      { x: 248.5, y: 127, connections: [14, 12] },
      { x: 248.5, y: 205, connections: [15, 13] },
      { x: 142.5, y: 201, connections: [14, 12] }
    ],
    creator_name: 'Luc Neples',
    is_approved: true,
    plays_count: 0,
    suggested_difficulty: 'difficile'
  },
];

// Define a constant for the canvas size to ensure it's square for both game and creation
const CANVAS_SIZE = 400;

// Default threshold values for each difficulty level (victory precision required)
const DEFAULT_THRESHOLDS = {
  facile: 96,
  moyen: 97,
  difficile: 98,
};

export default function DesembrouilleMoi() {
  const [gameState, setGameState] = useState('menu'); // menu, preview, playing
  const [currentShape, setCurrentShape] = useState(null);
  const [currentShapeName, setCurrentShapeName] = useState('');
  const [originalPoints, setOriginalPoints] = useState([]);
  const [scrambledPoints, setScrambledPoints] = useState([]);
  const [playerPoints, setPlayerPoints] = useState([]);
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [previewTimer, setPreviewTimer] = useState(0);
  const [bestScores, setBestScores] = useState([]);
  const [finalTime, setFinalTime] = useState(0);
  const [bestTimeForShape, setBestTimeForShape] = useState(null);
  const [viewMode, setViewMode] = useState('community'); // Set 'community' as default view
  const [isGameWon, setIsGameWon] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [playerDifficulty, setPlayerDifficulty] = useState('facile');
  const [isOfflineMode, setIsOfflineMode] = useState(false); // État pour le mode de secours
  const [currentThreshold, setCurrentThreshold] = useState(96); // Seuil du dessin actuel
  const [currentPrecision, setCurrentPrecision] = useState(0);
  const [targetPrecision, setTargetPrecision] = useState(90); // Kept for potential display, but not for victory logic
  const [frozenPoints, setFrozenPoints] = useState([]); // Points figés au moment de la victoire
  const [frozenPrecision, setFrozenPrecision] = useState(0); // Précision figée au moment de la victoire
  const [showSignaturePrompt, setShowSignaturePrompt] = useState(false);
  const [playerNameInput, setPlayerNameInput] = useState('');
  const [pendingScoreData, setPendingScoreData] = useState(null);
  const [showEmailPrompt, setShowEmailPrompt] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [sharePseudo, setSharePseudo] = useState('');
  const [shareContact, setShareContact] = useState('');
  const [isSendingShare, setIsSendingShare] = useState(false);
  const [rotationChallenge, setRotationChallenge] = useState(null); // 'right' | 'left' | null
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [challengeMessage, setChallengeMessage] = useState(null); // Message de défi
  const [savedPlayerName, setSavedPlayerName] = useState(() => localStorage.getItem('playerPseudo') || '');
  const [feedbackText, setFeedbackText] = useState('');
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [showShapeInstructions, setShowShapeInstructions] = useState(false);
  const [editingInstructions, setEditingInstructions] = useState('');

  const canvasRef = useRef(null);

  useEffect(() => {
    checkAuth();
    checkForChallenge();
  }, []);

  useEffect(() => {
    // On ne charge les scores que si on n'est pas en mode hors-ligne
    if (!isOfflineMode) {
      loadBestScores();
    }
  }, [isOfflineMode]);

  const checkAuth = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
      const savedPseudo = localStorage.getItem('playerPseudo');
      if (savedPseudo) setSavedPlayerName(savedPseudo);
      setIsLoadingUser(false);
    } catch (error) {
      // Permettre l'accès en mode invité
      setCurrentUser(null);
      setIsLoadingUser(false);
    }
  };

  const checkForChallenge = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const challengeShape = urlParams.get('challenge');
    const challengeTime = urlParams.get('time');
    const challengeDifficulty = urlParams.get('difficulty');
    const sender = urlParams.get('sender');

    if (challengeShape && challengeTime && challengeDifficulty) {
      setChallengeMessage(`${sender || 'Un ami'} a réalisé ce dessin en ${challengeTime}s... dis-moi si tu as fait mieux ! 🎯`);
      
      // Charger le dessin correspondant
      try {
        const shapes = await base44.entities.CustomShape.filter({ name: challengeShape });
        if (shapes.length > 0) {
          setViewMode('game');
          startNewGame(shapes[0], challengeDifficulty);
        }
      } catch (error) {
        // Utiliser les fallback shapes si offline
        const fallbackShape = FALLBACK_SHAPES.find(s => s.name === challengeShape);
        if (fallbackShape) {
          setViewMode('game');
          startNewGame(fallbackShape, challengeDifficulty);
        }
      }
    }
  };

  const importFallbackShapes = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;

    if (!window.confirm(`Voulez-vous importer les ${FALLBACK_SHAPES.length} dessins de base dans la base de données ?`)) {
      return;
    }

    try {
      for (const shape of FALLBACK_SHAPES) {
        await base44.entities.CustomShape.create({
          name: shape.name,
          points: shape.points,
          creator_name: shape.creator_name,
          is_approved: true,
          plays_count: 0,
          suggested_difficulty: shape.suggested_difficulty
        });
      }
      alert('Dessins importés avec succès !');
      window.location.reload();
    } catch (error) {
      alert('Erreur lors de l\'importation : ' + error.message);
    }
  };




  const loadBestScores = async () => {
    try {
      const scores = await base44.entities.GameScore.list('-created_date', 50); // Fetch more scores to filter from
      const filteredScores = scores.filter(score => score.time <= 60); // Filter for scores under 60 seconds
      setBestScores(filteredScores);
    } catch (error) {
      // Gestion silencieuse - pas de scores disponibles
      setBestScores([]);
    }
  };

  const loadBestTimeForShapeAndDifficulty = async (shapeName, difficulty) => {
    if (isOfflineMode) {
      setBestTimeForShape(null);
      return;
    }
    try {
      const existingScores = await base44.entities.GameScore.filter({ 
        shape_type: shapeName,
        difficulty: difficulty 
      });
      const validScores = existingScores.filter(score => score.time <= 60);
      const bestScore = validScores.sort((a, b) => a.time - b.time)[0];
      setBestTimeForShape(bestScore ? bestScore.time : null);
    } catch (error) {
      // Gestion silencieuse de l'erreur - pas de meilleur temps disponible
      setBestTimeForShape(null);
    }
  };

  const startNewGame = (shape, difficulty) => {
    const gameDifficulty = difficulty || 'facile'; // Assign default value if difficulty is undefined

    if (!shape || !shape.points) {
      console.error("Attempted to start a game without a valid shape.");
      return;
    }

    setPlayerDifficulty(gameDifficulty);
    setBestTimeForShape(null);
    const shapeThreshold = shape.threshold || 96;
    setCurrentThreshold(shapeThreshold);
    setTargetPrecision(shapeThreshold); // Seuil requis pour gagner

    const original = shape.points;
    const shapeNameForScore = shape.name || 'custom';

    setCurrentShape(shape);
    setCurrentShapeName(shapeNameForScore);
    setOriginalPoints(original);

    // La logique des numéros visibles est supprimée (was 'visibleNumbers')

    let scrambled = scramblePoints(original);
    let precision = calculateShapeSimilarity(original, scrambled) * 100;
    
    // Remélanger si la précision de départ est trop élevée
    while (precision > 75) {
      scrambled = scramblePoints(original);
      precision = calculateShapeSimilarity(original, scrambled) * 100;
    }
    
    setScrambledPoints(scrambled);
    setPlayerPoints([...scrambled]);
    setCurrentPrecision(Math.round(precision));
    setFrozenPoints([]); // Reset frozen points
    setFrozenPrecision(0); // Reset frozen precision
    setRotationChallenge(null); // Reset rotation challenge

    setMoves(0);
    setGameState('preview');
    setPreviewTimer(4);
    setIsGameWon(false);
    setShowSignaturePrompt(false); // Make sure this is false when starting a new game
    setPendingScoreData(null); // Clear any pending score data

    // Charger le meilleur temps pour ce dessin ET cette difficulté spécifiquement
    loadBestTimeForShapeAndDifficulty(shapeNameForScore, gameDifficulty);

    const countdown = setInterval(() => {
      setPreviewTimer(prev => {
        if (prev <= 1) {
          clearInterval(countdown);
          setGameState('playing');
          setStartTime(Date.now());
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const rotatePoints90 = (points, direction) => {
    // Rotation de 90° autour du centre (200, 200)
    const centerX = 200;
    const centerY = 200;

    return points.map(point => {
      const relX = point.x - centerX;
      const relY = point.y - centerY;

      let newRelX, newRelY;
      if (direction === 'right') {
        // Rotation 90° sens horaire: (x,y) -> (y, -x)
        newRelX = relY;
        newRelY = -relX;
      } else {
        // Rotation 90° sens antihoraire: (x,y) -> (-y, x)
        newRelX = -relY;
        newRelY = relX;
      }

      return {
        ...point,
        x: centerX + newRelX,
        y: centerY + newRelY
      };
    });
  };

  const scramblePoints = (points) => {
    return points.map(point => {
      const newX = point.x + (Math.random() - 0.5) * 250;
      const newY = point.y + (Math.random() - 0.5) * 250;
      return {
        ...point,
        x: Math.max(15, Math.min(385, newX)),
        y: Math.max(15, Math.min(385, newY)),
        connections: point.connections || [],
        curveTypes: point.curveTypes || {}
      };
    });
  };

  const checkVictory = useCallback((currentPoints) => {
    // Cette fonction n'est plus utilisée directement, la logique est dans handlePointMove
    const precision = calculateShapeSimilarity(originalPoints, currentPoints);
    const precisionPercent = precision * 100;
    
    // IMPORTANT: Ne valider QUE si on atteint strictement le seuil requis
    return precisionPercent >= currentThreshold;
  }, [originalPoints, currentThreshold]);

  const handlePointMove = (index, newPosition) => {
    if (isGameWon || isReviewing) return; // Prevent moves if game is won or reviewing

    const newPoints = [...playerPoints];
    newPoints[index] = { ...newPoints[index], ...newPosition };

    // Incrémenter les mouvements immédiatement
    setMoves(prev => prev + 1);

    // Si on est en mode défi rotation, valider contre la version tournée
    const targetPoints = rotationChallenge 
      ? rotatePoints90(originalPoints, rotationChallenge)
      : originalPoints;

    // Calculer la nouvelle précision
    const newPrecision = calculateShapeSimilarity(targetPoints, newPoints);
    const precisionPercent = newPrecision * 100;
    const precisionRounded = Math.round(precisionPercent);
    
    // VÉRIFICATION: Victoire atteinte ?
    const hasWon = precisionPercent >= currentThreshold;
    
    if (hasWon) {
      // FIGER IMMÉDIATEMENT L'ÉTAT AVANT TOUTE MISE À JOUR
      setFrozenPoints([...newPoints]); // Sauvegarder les points exacts de la victoire
      setFrozenPrecision(precisionRounded); // Sauvegarder la précision exacte
      setIsGameWon(true);
      
      const endTime = Date.now();
      const timeTaken = Math.floor((endTime - startTime) / 1000);
      setFinalTime(timeTaken);

      const completeGame = async (time) => {
        // Ajouter le temps de cette partie au temps total de jeu
        const totalPlayTime = parseInt(localStorage.getItem('totalPlayTime') || '0');
        const newTotalTime = totalPlayTime + time;
        localStorage.setItem('totalPlayTime', newTotalTime.toString());

        // Vérifier si on doit afficher le prompt email (après 15 minutes = 900 secondes)
        const hasEmail = currentUser && currentUser.notification_email;
        if (!hasEmail && newTotalTime >= 900 && totalPlayTime < 900) {
          setShowEmailPrompt(true);
        }

        // Only attempt to fetch existing scores if not in offline mode
        let bestScore = null;
        let isNewRecord = false;
        let previousHolder = null;
        if (!isOfflineMode) {
          try {
            const existingScores = await base44.entities.GameScore.filter({ 
              shape_type: currentShapeName,
              difficulty: playerDifficulty 
            });
            // Filtrer les scores pour ne garder que ceux sous 60s
            const validScores = existingScores.filter(score => score.time <= 60);
            bestScore = validScores.sort((a, b) => a.time - b.time)[0];
            setBestTimeForShape(bestScore ? bestScore.time : null);

            // Vérifier si c'est un nouveau record
            isNewRecord = !bestScore || time < bestScore.time;
            if (isNewRecord && bestScore) {
              previousHolder = bestScore.player_name && bestScore.player_name !== 'anonyme' ? bestScore.player_name : null;
            }
          } catch (error) {
            // Gestion silencieuse
            setBestTimeForShape(null);
          }
        }

        // Si c'est un nouveau record, demander la signature
        if (isNewRecord && !isOfflineMode) {
          setPendingScoreData({
            moves: moves + 1,
            time: time,
            difficulty: playerDifficulty,
            shape_type: currentShapeName,
            previousRecordHolder: previousHolder
          });
          setShowSignaturePrompt(true);
        } else {
          // Sinon, sauvegarder directement sans nom
          if (!isOfflineMode) {
            try {
              await base44.entities.GameScore.create({
                moves: moves + 1,
                time: time,
                difficulty: playerDifficulty,
                shape_type: currentShapeName,
                player_name: 'anonyme'
              });
              loadBestScores();
            } catch (error) {
              // Gestion silencieuse - la sauvegarde a échoué
            }
          }
        }
      };

      completeGame(timeTaken);
      
      // NE PAS mettre à jour playerPoints ni currentPrecision après la victoire
      return;
    }
    
    // Seulement si pas de victoire, continuer normalement
    setPlayerPoints(newPoints);
    setCurrentPrecision(precisionRounded);
  };

  const handleSignRecord = async () => {
    if (!pendingScoreData) return;
    
    const playerName = playerNameInput.trim() || 'anonyme';
    setSavedPlayerName(playerName); // Sauvegarder pour le partage
    
    try {
      await base44.entities.GameScore.create({
        ...pendingScoreData,
        player_name: playerName
      });
      loadBestScores();
    } catch (error) {
      // Gestion silencieuse
    }
    
    setShowSignaturePrompt(false);
    setPendingScoreData(null);
    setPlayerNameInput('');
  };

  const handleSkipSignature = async () => {
    if (!pendingScoreData) return;
    
    try {
      await base44.entities.GameScore.create({
        ...pendingScoreData,
        player_name: 'anonyme'
      });
      loadBestScores();
    } catch (error) {
      // Gestion silencieuse
    }
    
    setShowSignaturePrompt(false);
    setPendingScoreData(null);
    setPlayerNameInput('');
  };

  const handleEmailSubmit = async () => {
    if (!emailInput.trim()) return;
    
    try {
      await base44.auth.updateMe({ notification_email: emailInput.trim() });
      const updatedUser = await base44.auth.me();
      setCurrentUser(updatedUser);
      setShowEmailPrompt(false);
      setEmailInput('');
    } catch (error) {
      // Gestion silencieuse
    }
  };

  const handleSkipEmail = () => {
    setShowEmailPrompt(false);
    setEmailInput('');
  };

  const handleSendFeedback = async () => {
    if (!feedbackText.trim()) {
      alert('Veuillez saisir un message.');
      return;
    }

    setIsSendingFeedback(true);
    try {
      const senderInfo = currentUser ? `${currentUser.email} (${currentUser.full_name || 'Utilisateur'})` : 'Utilisateur anonyme';
      await base44.integrations.Core.SendEmail({
        to: 'luc.neples@gmail.com',
        subject: 'Désembrouille-moi - Suggestion d\'amélioration',
        body: `Suggestion reçue de : ${senderInfo}\n\n${feedbackText}`
      });
      alert('Merci pour votre suggestion ! 🎉');
      setFeedbackText('');
      setShowInfoModal(false);
    } catch (error) {
      alert('Erreur lors de l\'envoi. Veuillez réessayer.');
    }
    setIsSendingFeedback(false);
  };

  const handleShareGame = async () => {
    if (!shareContact.trim()) {
      alert('Veuillez saisir un email ou numéro de téléphone.');
      return;
    }

    const pseudo = sharePseudo.trim() || 'Un ami';
    // Utiliser l'URL publique de l'app, pas l'URL de développement
    const gameUrl = window.location.origin.includes('modal.host') 
      ? 'https://desembrouille-moi.base44.app' 
      : window.location.origin;
    const message = `${pseudo} t'invite à jouer à Désembrouille-moi ! Essaie de battre ses records 🎮 ${gameUrl}`;

    // Détecter si c'est un email ou un téléphone
    const isEmail = shareContact.includes('@');
    const isPhone = /^[\d\s\+\-\.]+$/.test(shareContact.replace(/\s/g, ''));

    if (isEmail) {
      // Ouvrir le client email avec message pré-rempli
      const subject = encodeURIComponent(`${pseudo} t'invite à jouer à Désembrouille-moi !`);
      const body = encodeURIComponent(`Salut !\n\n${pseudo} t'invite à jouer à Désembrouille-moi, un jeu de puzzle où tu dois reconstituer des dessins.\n\nEssaie de battre ses records ! 🎮\n\nClique ici pour jouer : ${gameUrl}\n\nBon jeu !`);
      window.open(`mailto:${shareContact.trim()}?subject=${subject}&body=${body}`, '_blank');
      setShowShareModal(false);
      setShareContact('');
    } else if (isPhone) {
      // Ouvrir l'app SMS
      const smsUrl = `sms:${shareContact.replace(/\s/g, '')}?body=${encodeURIComponent(message)}`;
      window.open(smsUrl, '_blank');
      setShowShareModal(false);
      setShareContact('');
    } else {
      alert('Format invalide. Entrez un email ou un numéro de téléphone.');
    }

    // Sauvegarder le pseudo si renseigné
    if (sharePseudo.trim() && shareEmail.trim()) {
      try {
        await base44.auth.updateMe({ 
          pseudo: sharePseudo.trim(),
          notification_email: shareEmail.trim() 
        });
      } catch (e) {}
    }
  };


  const startRotationChallenge = (direction) => {
    setRotationChallenge(direction);
    setIsGameWon(false);
    setGameState('preview');
    setPreviewTimer(4);
    setFrozenPoints([]);
    setFrozenPrecision(0);
    setShowSignaturePrompt(false);
    setPendingScoreData(null);

    // Générer un nouveau mélange
    const newScrambled = scramblePoints(originalPoints);
    setScrambledPoints(newScrambled);

    // Calculer la cible tournée pour le calcul de précision
    const rotatedTarget = rotatePoints90(originalPoints, direction);

    const countdown = setInterval(() => {
      setPreviewTimer(prev => {
        if (prev <= 1) {
          clearInterval(countdown);
          setPlayerPoints([...newScrambled]);
          setMoves(0);
          setGameState('playing');
          setStartTime(Date.now());
          setCurrentPrecision(Math.round(calculateShapeSimilarity(rotatedTarget, newScrambled) * 100));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resetLevel = () => {
    setIsGameWon(false);
    setGameState('preview');
    setPreviewTimer(4);
    setFrozenPoints([]); // Reset frozen points on restart
    setFrozenPrecision(0); // Reset frozen precision on restart
    setShowSignaturePrompt(false); // Hide prompt if visible
    setPendingScoreData(null); // Clear pending score data
    setRotationChallenge(null); // Reset rotation challenge

    // Générer un nouveau mélange à chaque recommencement
    const newScrambled = scramblePoints(originalPoints);
    setScrambledPoints(newScrambled);

    const countdown = setInterval(() => {
      setPreviewTimer(prev => {
        if (prev <= 1) {
          clearInterval(countdown);
          setPlayerPoints([...newScrambled]);
          setMoves(0);
          setGameState('playing');
          setStartTime(Date.now());
          setCurrentPrecision(Math.round(calculateShapeSimilarity(originalPoints, newScrambled) * 100)); // Reset precision
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const goToCommunity = () => {
    setGameState('menu'); // Reset game state for when returning to game view later
    setViewMode('community');
    setShowSignaturePrompt(false); // Hide prompt if visible
    setPendingScoreData(null); // Clear pending score data
  };

  const handleReview = () => {
    if (isGameWon) return; // Cannot review if the game is already won
    setIsReviewing(true);
    setTimeout(() => {
      setIsReviewing(false);
    }, 1000);
  };

  const handleCustomShapeSelect = (customShape, difficulty) => {
    const selectedDifficulty = difficulty || 'facile'; // Assign default value if difficulty is undefined
    setPlayerDifficulty(selectedDifficulty);
    setViewMode('game'); // Switch to game view when a shape is selected
    startNewGame(customShape, selectedDifficulty);
  };

  if (isLoadingUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <MobileOptimizations />
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-2 md:p-4">
        <div className="max-w-4xl mx-auto">
          {/* HAUT DE PAGE */}
          {viewMode !== 'game' && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-4 md:mb-8"
          >
            <div className="flex justify-center items-center gap-4 mb-2">
              <Button 
                variant="outline" 
                size="icon" 
                className="border-teal-600 text-teal-700 hover:bg-teal-50"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="border-blue-600 text-blue-700 hover:bg-blue-50"
                onClick={() => setShowInfoModal(true)}
              >
                <Info className="w-4 h-4" />
              </Button>
              <Link to={createPageUrl('Profile')}>
                <Button variant="outline" size="icon" className="border-teal-600 text-teal-700 hover:bg-teal-50">
                  <User className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-2">
              Désembrouille-moi
            </h1>
            <p className="text-sm md:text-base text-slate-600 px-4">
              Reconstitue le dessin en remettant les points à leur place
            </p>

            <div className="flex justify-center items-center gap-2 mt-3 mb-1">
              <input
                type="text"
                placeholder="Votre pseudo (facultatif)"
                value={savedPlayerName || ''}
                onChange={e => setSavedPlayerName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { localStorage.setItem('playerPseudo', savedPlayerName || ''); e.target.blur(); } }}
                className="text-sm border border-slate-300 rounded-full px-4 py-1 text-center w-48 focus:outline-none focus:border-teal-500"
              />
              <button
                onClick={() => { localStorage.setItem('playerPseudo', savedPlayerName || ''); alert('Pseudo sauvegardé !'); }}
                className="text-sm bg-teal-600 text-white px-3 py-1 rounded-full hover:bg-teal-700"
              >OK</button>
            </div>
            <div className="flex justify-center gap-1 md:gap-2 mt-4">
              <Button
                variant={viewMode === 'community' ? "default" : "outline"}
                onClick={() => setViewMode('community')}
                size="sm"
                className={`text-xs md:text-sm px-3 md:px-4 ${viewMode === 'community' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-teal-600 text-teal-700 hover:bg-teal-50'}`}
              >
                Dessins de la Communauté
              </Button>
              <Button
                variant={viewMode === 'creator' ? "default" : "outline"}
                onClick={() => setViewMode('creator')}
                size="sm"
                className={`text-xs md:text-sm px-3 md:px-4 ${viewMode === 'creator' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-teal-600 text-teal-700 hover:bg-teal-50'}`}
              >
                Créer
              </Button>
              {currentUser && currentUser.role === 'admin' && (
                <Button
                  variant="outline"
                  onClick={importFallbackShapes}
                  size="sm"
                  className="text-xs md:text-sm px-3 md:px-4 border-orange-600 text-orange-700 hover:bg-orange-50"
                >
                  Importer dessins
                </Button>
              )}
            </div>
            {isOfflineMode && (
                              <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-orange-600 text-sm mt-2 font-medium"
                              >
                                Mode hors-ligne activé. Certaines fonctionnalités (création, sauvegarde des scores) sont désactivées.
                              </motion.p>
                            )}
                          </motion.div>
            )}

            {/* Boutons en mode jeu */}
            {viewMode === 'game' && (
              <>
                <div className="flex justify-center items-center mb-2 px-2 gap-4">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="border-teal-600 text-teal-700 hover:bg-teal-50"
                    onClick={() => setShowShareModal(true)}
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="border-blue-600 text-blue-700 hover:bg-blue-50"
                    onClick={() => setShowInfoModal(true)}
                  >
                    <Info className="w-4 h-4" />
                  </Button>
                  <Link to={createPageUrl('Profile')}>
                    <Button variant="outline" size="icon" className="border-teal-600 text-teal-700 hover:bg-teal-50">
                      <User className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>

                <div className="flex justify-center gap-1 md:gap-2 mb-4">
                  <Button
                    variant={viewMode === 'community' ? "default" : "outline"}
                    onClick={() => setViewMode('community')}
                    size="sm"
                    className={`text-xs md:text-sm px-3 md:px-4 ${viewMode === 'community' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-teal-600 text-teal-700 hover:bg-teal-50'}`}
                  >
                    Dessins de la Communauté
                  </Button>
                  <Button
                    variant={viewMode === 'creator' ? "default" : "outline"}
                    onClick={() => setViewMode('creator')}
                    size="sm"
                    className={`text-xs md:text-sm px-3 md:px-4 ${viewMode === 'creator' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-teal-600 text-teal-700 hover:bg-teal-50'}`}
                  >
                    Créer
                  </Button>
                </div>
              </>
            )}

                          {/* Modal Instructions du dessin */}
                          <AnimatePresence>
                            {showShapeInstructions && currentShape && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
                                onClick={() => {
                                  setShowShapeInstructions(false);
                                  setEditingInstructions('');
                                }}
                              >
                                <motion.div
                                  initial={{ scale: 0.9, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.9, opacity: 0 }}
                                  className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                      <Info className="w-5 h-5 text-blue-600" />
                                      Consigne
                                    </h2>
                                    <Button variant="ghost" size="icon" onClick={() => {
                                      setShowShapeInstructions(false);
                                      setEditingInstructions('');
                                    }}>
                                      <X className="w-5 h-5" />
                                    </Button>
                                  </div>
                                  {currentShape.instructions && editingInstructions === '' ? (
                                    <>
                                      <div className="p-4 bg-blue-50 rounded-lg mb-3">
                                        <p className="text-slate-700">{currentShape.instructions}</p>
                                      </div>
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => setShowShapeInstructions(false)}
                                          variant="outline"
                                          className="flex-1"
                                        >
                                          Fermer
                                        </Button>
                                        {currentUser && currentUser.role === 'admin' && (
                                          <Button
                                            onClick={() => setEditingInstructions(currentShape.instructions)}
                                            className="flex-1 bg-orange-600 hover:bg-orange-700"
                                          >
                                            Modifier
                                          </Button>
                                        )}
                                      </div>
                                    </>
                                  ) : currentUser && currentUser.role === 'admin' ? (
                                    <>
                                      <Input
                                        value={editingInstructions || currentShape.instructions || ''}
                                        onChange={(e) => setEditingInstructions(e.target.value)}
                                        placeholder="Consigne ici"
                                        maxLength={200}
                                        className="mb-3"
                                        autoFocus
                                      />
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => {
                                            setShowShapeInstructions(false);
                                            setEditingInstructions('');
                                          }}
                                          variant="outline"
                                          className="flex-1"
                                        >
                                          Annuler
                                        </Button>
                                        <Button
                                          onClick={async () => {
                                            try {
                                              await base44.entities.CustomShape.update(currentShape.id, {
                                                instructions: editingInstructions.trim() || undefined
                                              });
                                              setCurrentShape({ ...currentShape, instructions: editingInstructions.trim() || undefined });
                                              setShowShapeInstructions(false);
                                              setEditingInstructions('');
                                              alert('Consigne mise à jour !');
                                            } catch (error) {
                                              alert('Erreur lors de la sauvegarde');
                                            }
                                          }}
                                          className="flex-1 bg-green-600 hover:bg-green-700"
                                        >
                                          Enregistrer
                                        </Button>
                                        </div>
                                        </>
                                        ) : (
                                        <div className="p-4 bg-orange-50 rounded-lg mb-3">
                                        <p className="text-sm text-orange-700">Seul l'admin peut modifier les consignes.</p>
                                        </div>
                                        )}
                                        </motion.div>
                                        </motion.div>
                                        )}

                          {/* Modal Infos */}
                            {showInfoModal && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
                                onClick={() => setShowInfoModal(false)}
                              >
                                <motion.div
                                  initial={{ scale: 0.9, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.9, opacity: 0 }}
                                  className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                      <Info className="w-5 h-5 text-blue-600" />
                                      Conseils & Infos
                                    </h2>
                                    <Button variant="ghost" size="icon" onClick={() => setShowInfoModal(false)}>
                                      <X className="w-5 h-5" />
                                    </Button>
                                  </div>

                                  <div className="space-y-4 text-slate-700">
                                    <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                                      <User className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                                      <p className="text-sm">
                                        Si vous voulez retrouver vos parties, vous pouvez vous identifier d'un clic sur le logo <User className="w-4 h-4 inline text-teal-600" />
                                      </p>
                                    </div>

                                    <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                                      <h3 className="font-semibold text-purple-900 mb-2 flex items-center gap-2">
                                        💡 Conseils pour démêler plus vite
                                      </h3>
                                      <ul className="space-y-2 text-sm">
                                        <li>• Repérez les lignes qui se croisent ou pas</li>
                                        <li>• Cherchez les formes particulières uniques dans le dessin pour les reconstituer en premier, les autres points suivront plus facilement</li>
                                      </ul>
                                    </div>

                                    <div className="border-t pt-4">
                                      <p className="text-sm text-slate-700 mb-3">
                                        Et si vous avez des idées pour améliorer le jeu, dites moi tout. Je vais essayer de le faire ! Merci
                                      </p>
                                      <Input
                                        type="text"
                                        placeholder="Votre suggestion..."
                                        value={feedbackText}
                                        onChange={(e) => setFeedbackText(e.target.value)}
                                        className="mb-2"
                                      />
                                      <Button
                                        onClick={handleSendFeedback}
                                        disabled={isSendingFeedback || !feedbackText.trim()}
                                        className="w-full bg-green-600 hover:bg-green-700"
                                      >
                                        {isSendingFeedback ? 'Envoi...' : 'Envoyer'}
                                      </Button>
                                    </div>

                                    <p className="text-center text-lg font-semibold text-teal-600">
                                      Bon jeu ! 🎮
                                    </p>
                                  </div>

                                  <Button
                                    onClick={() => setShowInfoModal(false)}
                                    variant="outline"
                                    className="w-full mt-4"
                                  >
                                    Fermer
                                  </Button>
                                </motion.div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Modal Partage */}
                          <AnimatePresence>
                            {showShareModal && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
                                onClick={() => setShowShareModal(false)}
                              >
                                <motion.div
                                  initial={{ scale: 0.9, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.9, opacity: 0 }}
                                  className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                      <Share2 className="w-5 h-5 text-teal-600" />
                                      Partager le jeu
                                    </h2>
                                    <Button variant="ghost" size="icon" onClick={() => setShowShareModal(false)}>
                                      <X className="w-5 h-5" />
                                    </Button>
                                  </div>

                                  <div className="space-y-4">
                                    <div>
                                      <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Votre email
                                      </label>
                                      <Input
                                        type="email"
                                        placeholder="votre@email.com"
                                        value={shareEmail}
                                        onChange={(e) => setShareEmail(e.target.value)}
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Votre pseudo
                                      </label>
                                      <Input
                                        type="text"
                                        placeholder="Ex: Champion42"
                                        value={sharePseudo}
                                        onChange={(e) => setSharePseudo(e.target.value)}
                                      />
                                      <p className="text-xs text-slate-500 mt-1">
                                        Ce pseudo servira à signer vos créations et records
                                      </p>
                                    </div>

                                    <div className="border-t pt-4">
                                      <label className="block text-sm font-medium text-slate-700 mb-1">
                                        Email ou téléphone du destinataire
                                      </label>
                                      <Input
                                        type="text"
                                        placeholder="ami@email.com ou 06 12 34 56 78"
                                        value={shareContact}
                                        onChange={(e) => setShareContact(e.target.value)}
                                      />
                                      <p className="text-xs text-slate-500 mt-1">
                                        Envoyez une invitation par email ou SMS
                                      </p>
                                    </div>

                                    <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600">
                                      <p className="font-medium mb-1">Aperçu du message :</p>
                                      <p className="italic">"{sharePseudo.trim() || 'Un ami'} t'invite à jouer à Désembrouille-moi ! Essaie de battre ses records 🎮"</p>
                                    </div>

                                    <Button
                                      onClick={handleShareGame}
                                      disabled={isSendingShare || !shareContact.trim()}
                                      className="w-full bg-teal-600 hover:bg-teal-700"
                                    >
                                      {isSendingShare ? 'Envoi...' : 'Envoyer l\'invitation'}
                                    </Button>
                                  </div>
                                </motion.div>
                              </motion.div>
                            )}
                          </AnimatePresence>

          <AnimatePresence mode="wait">
            {viewMode === 'creator' && (
                <motion.div key="creator" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
                  <ShapeCreator 
                    onBack={() => setViewMode('community')} 
                    canvasWidth={CANVAS_SIZE} 
                    canvasHeight={CANVAS_SIZE}
                    onPlayLocalShape={(shape, difficulty) => {
                      setViewMode('game');
                      startNewGame(shape, difficulty);
                    }}
                    isOffline={isOfflineMode}
                  />
                </motion.div>
              )}

            {viewMode === 'community' && (
              <motion.div key="community" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
                <CommunityShapes
                  onShapeSelect={handleCustomShapeSelect}
                  loadBestScores={loadBestScores} // Pass loadBestScores to allow CommunityShapes to refresh scores
                  fallbackShapes={FALLBACK_SHAPES} // Passe les dessins de secours
                  isOffline={isOfflineMode} // Informe le composant de l'état
                />
              </motion.div>
            )}

            {viewMode === 'game' && (
                <motion.div key="game" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }}>
                  <Card className="bg-white/90 backdrop-blur-sm shadow-xl border-0">
                    <CardContent className="p-2 md:p-6">
                    <AnimatePresence mode="wait">
                      {gameState === 'menu' && (
                        // This 'menu' state is now mostly a fallback if someone navigates directly to /game
                        // or if goToCommunity sets game state to menu. The primary entry is via selecting a shape.
                        <motion.div key="menu" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                          className="text-center space-y-4 md:space-y-6 flex flex-col items-center justify-center h-96">
                          <Users className="w-12 h-12 text-slate-400 mb-4" />
                          <h3 className="text-xl font-semibold text-slate-700">Prêt à jouer ?</h3>
                          <p className="text-slate-500 max-w-sm">Sélectionnez un dessin créé par d'autres joueurs pour commencer une partie.</p>
                          <Button onClick={() => setViewMode('community')} size="lg" className="bg-blue-600 hover:bg-blue-700">Voir les dessins de la communauté</Button>
                        </motion.div>
                      )}

                      {gameState === 'preview' && (
                        <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center space-y-4">
                          <div className="text-xl md:text-2xl font-bold text-slate-800 mb-4">Mémorise ce dessin !</div>
                          <div className="text-4xl md:text-6xl font-bold text-blue-600 mb-4">{previewTimer}</div>
                          <GameCanvas points={originalPoints} isPreview={true} onPointMove={() => { }} width={CANVAS_SIZE} height={CANVAS_SIZE} filledAreas={currentShape?.filledAreas} />
                        </motion.div>
                        )}

                      {gameState === 'playing' && (
                        <motion.div key="playing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4 pb-20">
                          {challengeMessage && !isGameWon && (
                            <motion.div 
                              initial={{ opacity: 0, y: -10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-4 bg-gradient-to-r from-orange-100 to-yellow-100 border-2 border-orange-400 rounded-lg text-center"
                            >
                              <p className="text-lg font-bold text-orange-900">
                                {challengeMessage}
                              </p>
                            </motion.div>
                          )}

                          {!isGameWon && (
                                              <motion.div key="game-info" className="flex justify-center items-center gap-4 p-3 bg-slate-50 rounded-lg">
                                                <div className="flex items-center gap-2">
                                                  <Clock className="w-4 h-4 text-blue-600" />
                                                  <span className="font-mono text-base font-medium text-slate-700">
                                                    <GameTimer startTime={startTime} />
                                                  </span>
                                                </div>
                                              </motion.div>
                                          )}

                          {!isGameWon && (
                                                            <div className="flex justify-center items-center gap-4 my-2">
                                                              <button
                                                                onClick={resetLevel}
                                                                className="bg-white/90 hover:bg-red-50 border border-slate-300 rounded-full p-2 shadow-md transition-all hover:border-red-300"
                                                                title="Recommencer"
                                                              >
                                                                <RotateCcw className="w-5 h-5 text-slate-700 hover:text-red-600" />
                                                              </button>
                                                              <button
                                                                onClick={() => setShowShapeInstructions(true)}
                                                                className={`${currentShape?.instructions ? 'text-red-600 hover:text-red-700' : 'text-gray-400 hover:text-gray-500'} transition-colors`}
                                                                title={currentShape?.instructions ? "Voir/modifier la consigne" : "Ajouter une consigne"}
                                                              >
                                                                <Info className="w-5 h-5" />
                                                              </button>
                                                              <button
                                                                onClick={handleReview}
                                                                className="bg-white/90 hover:bg-blue-50 border border-slate-300 rounded-full p-2 shadow-md transition-all hover:border-blue-300"
                                                                title="Revoir"
                                                              >
                                                                <Eye className="w-5 h-5 text-slate-700 hover:text-blue-600" />
                                                              </button>
                                                            </div>
                                                           )}

                                                          <div className="w-full max-w-[400px] mx-auto mb-4">
                                                            <GameCanvas
                                                              points={isReviewing ? originalPoints : (isGameWon ? frozenPoints : playerPoints)}
                                                              isPreview={isReviewing}
                                                              onPointMove={handlePointMove}
                                                              isLocked={isGameWon}
                                                              difficulty={playerDifficulty}
                                                              width={CANVAS_SIZE}
                                                              height={CANVAS_SIZE}
                                                              filledAreas={currentShape?.filledAreas}
                                                            />
                                                          </div>

                          {/* Barre de progression fixée en bas */}
                          {!isGameWon && (
                            <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm shadow-lg px-4 py-3 z-50 border-t border-slate-200">
                              <div className="max-w-4xl mx-auto">
                                <div className="relative w-full h-8 bg-slate-200 rounded-full overflow-hidden">
                                  {/* Barre de progression (70% à 100%) */}
                                  <motion.div 
                                    className={`absolute left-0 top-0 h-full rounded-full ${
                                      currentPrecision >= currentThreshold
                                        ? 'bg-green-500' 
                                        : 'bg-blue-500'
                                    }`}
                                    style={{ width: `${Math.max(0, Math.min(100, ((currentPrecision - 70) / 30) * 100))}%`, transition: "width 0.2s" }}
                                  />
                                  {/* Repère du seuil à atteindre */}
                                  <div 
                                    className="absolute top-0 h-full w-1 bg-red-500 z-10"
                                    style={{ left: `${((currentThreshold - 70) / 30) * 100}%` }}
                                  />
                                  {/* Affichage des pourcentages */}
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-base font-bold text-white drop-shadow-md">
                                      {currentPrecision}% / {currentThreshold}%
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          <AnimatePresence>
                            {showEmailPrompt && (
                              <motion.div key="email-prompt" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                                <Card className="mt-4 bg-gradient-to-r from-teal-50 to-blue-50 border-2 border-teal-300">
                                  <CardHeader className="text-center pb-3">
                                    <CardTitle className="flex items-center justify-center gap-2 text-lg text-teal-800">
                                      <Trophy className="w-5 h-5 text-teal-600" />
                                      15 minutes de jeu ! 🎉
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-3">
                                    <p className="text-center text-sm text-slate-700">
                                      Vous aimez le jeu ! Laissez votre email pour être averti des nouveaux dessins et défis.
                                    </p>
                                    <Input
                                      type="email"
                                      placeholder="votre@email.com"
                                      value={emailInput}
                                      onChange={(e) => setEmailInput(e.target.value)}
                                      onKeyPress={(e) => {
                                        if (e.key === 'Enter') {
                                          handleEmailSubmit();
                                        }
                                      }}
                                      className="text-center"
                                    />
                                    <div className="flex gap-2">
                                      <Button
                                        onClick={handleEmailSubmit}
                                        className="flex-1 bg-teal-600 hover:bg-teal-700 text-sm"
                                      >
                                        M'inscrire
                                      </Button>
                                      <Button
                                        onClick={handleSkipEmail}
                                        variant="outline"
                                        className="flex-1 text-sm"
                                      >
                                        Peut-être plus tard
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              </motion.div>
                            )}

                            {isGameWon && (
                              <motion.div key="victory-banner" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                                {showSignaturePrompt ? (
                                  <Card className="mt-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-400">
                                    <CardHeader className="text-center pb-3">
                                      <CardTitle className="flex items-center justify-center gap-2 text-xl text-orange-800">
                                        <Trophy className="w-6 h-6 text-yellow-600" />
                                        Nouveau Record ! 🎉
                                      </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                      <p className="text-center text-slate-700 font-medium">
                                        Signez votre record pour la postérité !
                                      </p>
                                      <Input
                                        type="text"
                                        placeholder="Entrez votre nom ou pseudo..."
                                        value={playerNameInput}
                                        onChange={(e) => setPlayerNameInput(e.target.value)}
                                        onKeyPress={(e) => {
                                          if (e.key === 'Enter') {
                                            handleSignRecord();
                                          }
                                        }}
                                        className="text-center text-lg"
                                        autoFocus
                                      />
                                      <div className="flex gap-3">
                                        <Button
                                          onClick={handleSignRecord}
                                          className="flex-1 bg-green-600 hover:bg-green-700"
                                        >
                                          Valider
                                        </Button>
                                        <Button
                                          onClick={handleSkipSignature}
                                          variant="outline"
                                          className="flex-1"
                                        >
                                          Peut-être plus tard
                                        </Button>
                                      </div>
                                    </CardContent>
                                  </Card>
                                ) : (
                                  <VictoryBanner
                                    moves={moves}
                                    time={finalTime}
                                    bestTime={bestTimeForShape}
                                    difficulty={playerDifficulty}
                                    precision={frozenPrecision}
                                    shapeName={currentShapeName}
                                    previousRecordHolder={pendingScoreData?.previousRecordHolder}
                                    isRotationChallenge={rotationChallenge !== null}
                                    rotationDirection={rotationChallenge}
                                    playerName={savedPlayerName}
                                    shapeId={currentShape?.id}
                                    onGoToCommunity={() => {
                                      setIsGameWon(false);
                                      setRotationChallenge(null);
                                      goToCommunity();
                                    }}
                                    onPlayAgain={() => {
                                      setIsGameWon(false);
                                      setRotationChallenge(null);
                                      startNewGame(currentShape, playerDifficulty);
                                    }}
                                    onRotationChallenge={startRotationChallenge}
                                  />
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}