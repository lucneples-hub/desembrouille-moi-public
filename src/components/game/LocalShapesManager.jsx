import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { 
  FolderOpen, 
  Play, 
  Pencil, 
  Trash2, 
  Download, 
  Upload, 
  Cloud, 
  CloudOff,
  Search,
  SortAsc,
  SortDesc,
  Calendar,
  Type,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function LocalShapesManager({ 
  localShapes, 
  onSaveLocalShapes, 
  onPlayShape, 
  onEditShape,
  isOffline 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date'); // 'date', 'name', 'points'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc', 'desc'
  const [syncing, setSyncing] = useState(false);
  const [selectedShapes, setSelectedShapes] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const fileInputRef = useRef(null);

  const filteredAndSortedShapes = () => {
    let result = [...localShapes];
    
    // Filtrer par recherche
    if (searchTerm) {
      result = result.filter(shape => 
        shape.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Trier
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'points':
          comparison = a.points.length - b.points.length;
          break;
        case 'date':
        default:
          comparison = new Date(a.created_date || 0) - new Date(b.created_date || 0);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return result;
  };

  const exportShapes = () => {
    const dataStr = JSON.stringify(localShapes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mes-dessins-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importShapes = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        if (!Array.isArray(imported)) {
          alert('Format invalide : le fichier doit contenir un tableau de dessins.');
          return;
        }
        
        // Valider chaque dessin
        const validShapes = imported.filter(shape => 
          shape.name && 
          Array.isArray(shape.points) && 
          shape.points.length >= 3
        );
        
        if (validShapes.length === 0) {
          alert('Aucun dessin valide trouvé dans le fichier.');
          return;
        }
        
        // Ajouter les dessins importés avec nouveaux IDs
        const newShapes = validShapes.map(shape => ({
          ...shape,
          id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          created_date: shape.created_date || new Date().toISOString()
        }));
        
        const updatedShapes = [...localShapes, ...newShapes];
        onSaveLocalShapes(updatedShapes);
        alert(`${newShapes.length} dessin(s) importé(s) avec succès !`);
      } catch (error) {
        alert('Erreur lors de la lecture du fichier. Vérifiez le format JSON.');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset input
  };

  const syncToCloud = async () => {
    if (isOffline) {
      alert('Synchronisation impossible en mode hors-ligne.');
      return;
    }
    
    if (localShapes.length === 0) {
      alert('Aucun dessin local à synchroniser.');
      return;
    }
    
    if (!confirm(`Envoyer ${localShapes.length} dessin(s) vers la communauté ? Ils seront visibles par tous les joueurs.`)) {
      return;
    }
    
    setSyncing(true);
    setSyncStatus(null);
    
    try {
      let creatorName = 'Créateur local';
      try {
        const user = await base44.auth.me();
        creatorName = user.full_name || user.email;
      } catch (err) {
        // Utilisateur non connecté, continuer avec le nom par défaut
      }
      
      let successCount = 0;
      let errorCount = 0;
      let firstError = null;
      
      for (const shape of localShapes) {
        try {
          const difficultyValue = shape.difficulty || 'moyen';
          await base44.entities.CustomShape.create({
            name: shape.name,
            points: shape.points,
            difficulty: difficultyValue,
            suggested_difficulty: difficultyValue,
            creator_name: creatorName,
            is_approved: true,
            plays_count: 0
          });
          successCount++;
        } catch (err) {
          console.error('Erreur sync shape:', shape.name, err);
          if (!firstError) firstError = err;
          errorCount++;
        }
      }
      
      setSyncStatus({
        success: successCount,
        error: errorCount
      });
      
      if (errorCount > 0 && firstError) {
        alert(`${errorCount} erreur(s). Détails: ${firstError.message || 'Erreur inconnue'}`);
      }
      
      if (successCount > 0 && confirm(`${successCount} dessin(s) synchronisé(s) ! Voulez-vous supprimer les copies locales ?`)) {
        onSaveLocalShapes([]);
      }
    } catch (error) {
      console.error('Erreur globale sync:', error);
      alert('Erreur lors de la synchronisation: ' + (error.message || 'Erreur inconnue'));
    }
    
    setSyncing(false);
  };

  const toggleSelect = (id) => { setSelectedShapes(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]); };
  const addToCommunity = () => {
    const existing = JSON.parse(localStorage.getItem("communityShapes") || "[]");
    const toAdd = localShapes.filter(s => selectedShapes.includes(s.id) && !existing.find(e => e.id === s.id));
    localStorage.setItem("communityShapes", JSON.stringify([...existing, ...toAdd]));
    setSelectedShapes([]);
    alert(toAdd.length + " dessin(s) ajouté(s) à la communauté !");
  };
  const deleteShape = (index) => {
    if (!confirm('Supprimer ce dessin local ?')) return;
    const updatedShapes = localShapes.filter((_, i) => i !== index);
    onSaveLocalShapes(updatedShapes);
  };

  const deleteAllShapes = () => {
    if (!confirm(`Supprimer TOUS les ${localShapes.length} dessins locaux ? Cette action est irréversible.`)) return;
    onSaveLocalShapes([]);
  };

  const shapes = filteredAndSortedShapes();

  const SortButton = ({ value, icon: Icon, label }) => (
    <Button
      variant={sortBy === value ? "default" : "outline"}
      size="sm"
      className={`h-8 ${sortBy === value ? 'bg-blue-600' : ''}`}
      onClick={() => {
        if (sortBy === value) {
          setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
          setSortBy(value);
          setSortOrder('desc');
        }
      }}
    >
      <Icon className="w-3 h-3 mr-1" />
      {label}
      {sortBy === value && (
        sortOrder === 'asc' ? <SortAsc className="w-3 h-3 ml-1" /> : <SortDesc className="w-3 h-3 ml-1" />
      )}
    </Button>
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-blue-500" />
            Mes dessins ({localShapes.length})
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Barre d'outils Import/Export/Sync */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={exportShapes}
            disabled={localShapes.length === 0}
            className="text-green-600 border-green-300 hover:bg-green-50"
          >
            <Download className="w-4 h-4 mr-1" />
            Exporter
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="text-blue-600 border-blue-300 hover:bg-blue-50"
          >
            <Upload className="w-4 h-4 mr-1" />
            Importer
          </Button>
          <Button variant="outline" size="sm" onClick={addToCommunity} disabled={selectedShapes.length === 0} className="text-purple-600 border-purple-300 hover:bg-purple-50">
            Ajouter à la communauté ({selectedShapes.length})
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={importShapes}
            className="hidden"
          />
          {localShapes.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={deleteAllShapes}
              className="text-red-600 border-red-300 hover:bg-red-50 ml-auto"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>

        {syncStatus && (
          <div className="p-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            ✓ {syncStatus.success} dessin(s) synchronisé(s)
            {syncStatus.error > 0 && `, ${syncStatus.error} erreur(s)`}
          </div>
        )}

        {localShapes.length > 0 && (
          <>
            {/* Recherche */}
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 h-8 text-sm"
              />
            </div>

            {/* Boutons de tri */}
            <div className="flex gap-1 flex-wrap">
              <SortButton value="date" icon={Calendar} label="Date" />
              <SortButton value="name" icon={Type} label="Nom" />
              <SortButton value="points" icon={Layers} label="Points" />
            </div>
          </>
        )}

        {/* Liste des dessins */}
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {localShapes.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              Aucun dessin sauvegardé localement
            </p>
          ) : shapes.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              Aucun résultat pour "{searchTerm}"
            </p>
          ) : (
            <AnimatePresence>
              {shapes.map((shape, index) => {
                const originalIndex = localShapes.findIndex(s => s.id === shape.id);
                return (
                  <div>
                    <input type="checkbox" checked={selectedShapes.includes(shape.id)} onChange={() => toggleSelect(shape.id)} className="w-4 h-4 mr-2 cursor-pointer flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{shape.name}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>{shape.points.length} pts</span>
                        <Badge variant="outline" className="text-xs h-4">
                          {shape.difficulty || 'moyen'}
                        </Badge>
                        {shape.created_date && (
                          <span>{new Date(shape.created_date).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 ml-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-green-600 hover:bg-green-50"
                        onClick={() => onPlayShape(shape)}
                        title="Jouer"
                      >
                        <Play className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                        onClick={() => onEditShape(originalIndex)}
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-600 hover:bg-red-50"
                        onClick={() => deleteShape(originalIndex)}
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </CardContent>
    </Card>
  );
}