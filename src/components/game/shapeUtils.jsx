
import _isEqualWith from 'lodash/isEqualWith';
import _sortBy from 'lodash/sortBy';

/**
 * Calcule le centroïde (centre géométrique) d'un ensemble de points.
 * @param {Array} points - Tableau de points {x, y}.
 * @returns {Object} - Le point {x, y} du centroïde.
 */
function calculateCentroid(points) {
  if (points.length === 0) return { x: 0, y: 0 };
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/**
 * Calcule la distance euclidienne entre deux points.
 */
function distance(p1, p2) {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}

/**
 * Normalise une forme: la centre sur l'origine et la met à l'échelle.
 * @param {Array} points - Tableau de points avec leurs connexions.
 * @returns {Array} - La nouvelle liste de points normalisés.
 */
function normalizeShape(points) {
  if (points.length === 0) return [];

  const centroid = calculateCentroid(points);

  // 1. Centrer les points sur l'origine (0,0)
  let centeredPoints = points.map(p => ({
    ...p,
    x: p.x - centroid.x,
    y: p.y - centroid.y,
  }));

  // 2. Trouver la distance maximale à l'origine pour mettre à l'échelle
  let maxDist = 0;
  centeredPoints.forEach(p => {
    // const d = Math.hypot(p.x, p.y); // Replaced for compatibility
    const d = Math.sqrt(Math.pow(p.x, 2) + Math.pow(p.y, 2));
    if (d > maxDist) {
      maxDist = d;
    }
  });

  if (maxDist === 0) return centeredPoints; // Évite la division par zéro

  // 3. Mettre à l'échelle pour que la forme tienne dans un cercle de rayon 1
  const normalized = centeredPoints.map(p => ({
    ...p,
    x: p.x / maxDist,
    y: p.y / maxDist,
  }));

  return normalized;
}

/**
 * Crée une signature pour une forme, indépendante de l'ordre des points.
 * @param {Array} points - Tableau de points normalisés.
 * @returns {Array} - Un tableau trié de signatures de points.
 */
function getShapeSignature(points) {
  const pointSignatures = points.map((point, index) => {
    const degree = point.connections.length;
    const edgeLengths = _sortBy(point.connections.map(connIndex => {
      return distance(point, points[connIndex]);
    }));

    return {
      degree,
      edgeLengths,
    };
  });

  // Trier les signatures pour les rendre indépendantes de l'ordre initial des points
  return _sortBy(pointSignatures, ['degree', (s) => s.edgeLengths.join(',')]);
}


/**
 * Calcule un score de similarité entre deux formes basées sur la distance des points.
 * Pour chaque point de la forme originale, il trouve le point le plus proche dans la forme actuelle
 * (en s'assurant que chaque point de la forme actuelle n'est utilisé qu'une seule fois).
 * Retourne une valeur entre 0 (complètement différent) et 1 (identique).
 * @param {Array} originalPoints 
 * @param {Array} currentPoints 
 * @returns {number}
 */
export function calculateShapeSimilarity(originalPoints, currentPoints) {
  if (!originalPoints || !currentPoints || originalPoints.length !== currentPoints.length || originalPoints.length === 0) {
    return 0;
  }

  const normOriginal = normalizeShape(originalPoints);
  const normCurrent = normalizeShape(currentPoints);

  let totalMinDistance = 0;
  let availableCurrentPoints = [...normCurrent]; // Copie des points courants pour les marquer comme "utilisés"

  for (const p_orig of normOriginal) {
    let bestMatch = { dist: Infinity, index: -1 };

    for (let i = 0; i < availableCurrentPoints.length; i++) {
      const p_curr = availableCurrentPoints[i];
      const d = distance(p_orig, p_curr);
      if (d < bestMatch.dist) {
        bestMatch = { dist: d, index: i };
      }
    }

    if (bestMatch.index !== -1) {
      totalMinDistance += bestMatch.dist;
      // Supprimer le point apparié pour qu'il ne soit pas réutilisé
      availableCurrentPoints.splice(bestMatch.index, 1);
    }
  }

  // La distance maximale théorique pour un point dans notre espace normalisé (cercle de rayon 1)
  // est 2 (d'un bord à l'autre du cercle). Donc la distance totale max est nombre de points * 2.
  const maxTotalDistance = normOriginal.length * 2;
  
  if (maxTotalDistance === 0) return 1; // Si pas de points, elles sont "identiques"

  // La similarité est 1 (parfait) moins la distance normalisée.
  const similarity = 1 - (totalMinDistance / maxTotalDistance);

  return Math.max(0, similarity); // S'assure de ne jamais retourner une valeur négative.
}


/**
 * Compare deux formes pour vérifier si elles sont isomorphes (avec tolérance).
 * @param {Array} shapeA - La première forme (points).
 * @param {Array} shapeB - La deuxième forme (points).
 * @param {number} tolerance - La tolérance pour la comparaison des longueurs (ex: 0.05 pour 5%).
 * @returns {boolean} - True si les formes sont considérées comme isomorphes.
 */
export function areShapesIsomorphic(shapeA, shapeB, tolerance) {
  const effectiveTolerance = tolerance === undefined ? 0.05 : tolerance;

  // Étape 1: Vérifications triviales
  if (shapeA.length !== shapeB.length || shapeA.length === 0) {
    return false;
  }
  
  const edgesA = shapeA.reduce((sum, p) => sum + p.connections.length, 0) / 2;
  const edgesB = shapeB.reduce((sum, p) => sum + p.connections.length, 0) / 2;
  if (edgesA !== edgesB) {
    return false;
  }

  // Étape 2: Normaliser les deux formes
  const normalizedA = normalizeShape(shapeA);
  const normalizedB = normalizeShape(shapeB);
  
  // Étape 3: Obtenir les signatures des formes
  const signatureA = getShapeSignature(normalizedA);
  const signatureB = getShapeSignature(normalizedB);

  // Étape 4: Comparer les signatures avec une tolérance
  return _isEqualWith(signatureA, signatureB, (valA, valB, key) => {
    // Si on compare les tableaux de longueurs d'arêtes
    if (key === 'edgeLengths' && Array.isArray(valA) && Array.isArray(valB)) {
      if (valA.length !== valB.length) return false;
      // Compare chaque longueur d'arête avec la tolérance
      for (let i = 0; i < valA.length; i++) {
        if (Math.abs(valA[i] - valB[i]) > effectiveTolerance) {
          return false;
        }
      }
      return true; // Les tableaux sont égaux avec tolérance
    }
    // Pour les nombres simples (comme `degree`)
    if (typeof valA === 'number' && typeof valB === 'number') {
      return Math.abs(valA - valB) <= effectiveTolerance;
    }
    // Laisse lodash gérer les autres cas (comparaison de structure)
    return undefined;
  });
}
