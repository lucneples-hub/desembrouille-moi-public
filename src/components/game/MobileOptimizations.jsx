import React, { useEffect } from 'react';

export default function MobileOptimizations() {
  useEffect(() => {
    // Prévenir le zoom sur double-tap sur iOS
    let lastTouchEnd = 0;
    const preventZoom = (e) => {
      const now = new Date().getTime();
      if (now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };
    
    document.addEventListener('touchend', preventZoom, { passive: false });
    
    // Gérer l'orientation de l'écran
    const handleOrientationChange = () => {
      setTimeout(() => {
        window.scrollTo(0, 1);
      }, 500);
    };
    
    window.addEventListener('orientationchange', handleOrientationChange);
    
    // Masquer la barre d'adresse sur iOS
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.scrollTo(0, 1);
      }, 0);
    });
    
    return () => {
      document.removeEventListener('touchend', preventZoom);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  return null;
}