import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Star, Send, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ShapeComments({ shapeName, isOffline }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (shapeName && !isOffline) {
      loadComments();
    } else {
      setLoading(false);
    }
  }, [shapeName, isOffline]);

  const loadComments = async () => {
    try {
      const data = await base44.entities.ShapeComment.filter({ shape_name: shapeName });
      setComments(data.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
    } catch (error) {
      console.error('Erreur chargement commentaires:', error);
    }
    setLoading(false);
  };

  const submitComment = async () => {
    if (!newComment.trim() || rating === 0) return;
    
    setSubmitting(true);
    try {
      await base44.entities.ShapeComment.create({
        shape_name: shapeName,
        comment: newComment.trim(),
        player_name: playerName.trim() || 'Anonyme',
        rating: rating
      });
      
      setNewComment('');
      setPlayerName('');
      setRating(0);
      setShowForm(false);
      loadComments();
    } catch (error) {
      alert('Erreur lors de l\'envoi du commentaire');
    }
    setSubmitting(false);
  };

  const averageRating = comments.length > 0 
    ? (comments.reduce((sum, c) => sum + (c.rating || 0), 0) / comments.length).toFixed(1)
    : null;

  if (isOffline) {
    return (
      <Card className="mt-4 bg-slate-50">
        <CardContent className="py-4 text-center text-slate-500 text-sm">
          Commentaires non disponibles hors-ligne
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-blue-500" />
            Avis ({comments.length})
          </div>
          {averageRating && (
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              <span className="font-bold text-yellow-600">{averageRating}</span>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!showForm ? (
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full"
            onClick={() => setShowForm(true)}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Laisser un avis
          </Button>
        ) : (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-3 p-3 bg-blue-50 rounded-lg"
          >
            <div className="flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1"
                >
                  <Star 
                    className={`w-6 h-6 transition-colors ${
                      star <= (hoverRating || rating) 
                        ? 'text-yellow-500 fill-yellow-500' 
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <Input
              placeholder="Votre nom (optionnel)"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="bg-white"
            />
            <Textarea
              placeholder="Votre commentaire..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="bg-white resize-none"
              rows={2}
            />
            <div className="flex gap-2">
              <Button
                onClick={submitComment}
                disabled={!newComment.trim() || rating === 0 || submitting}
                size="sm"
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                <Send className="w-4 h-4 mr-2" />
                {submitting ? 'Envoi...' : 'Envoyer'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  setNewComment('');
                  setRating(0);
                }}
              >
                Annuler
              </Button>
            </div>
          </motion.div>
        )}

        {loading ? (
          <div className="text-center text-slate-500 py-4">Chargement...</div>
        ) : comments.length === 0 ? (
          <div className="text-center text-slate-500 py-4 text-sm">
            Aucun avis pour ce dessin
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            <AnimatePresence>
              {comments.slice(0, 5).map((comment) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-2 bg-slate-50 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3 text-slate-400" />
                      <span className="text-sm font-medium">{comment.player_name || 'Anonyme'}</span>
                    </div>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3 h-3 ${
                            star <= comment.rating 
                              ? 'text-yellow-500 fill-yellow-500' 
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">{comment.comment}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}