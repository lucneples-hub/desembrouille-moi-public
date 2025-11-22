
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCcw, Clock, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

export default function GameControls({ moves, startTime }) {
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    if (!startTime) return;

    const interval = setInterval(() => {
      setCurrentTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex justify-center items-center p-4 bg-slate-50 rounded-lg"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-600" />
          <span className="font-mono text-lg font-medium text-slate-700">
            {formatTime(currentTime)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-slate-600" />
          <span className="font-medium text-slate-700">
            {moves} mouvements
          </span>
        </div>
      </div>
    </motion.div>
  );
}
