import React from 'react';
const motion = new Proxy({}, {
  get: (_, tag) => React.forwardRef(({ children, ...props }, ref) => {
    const clean = Object.fromEntries(
      Object.entries(props).filter(([k]) => !['initial','animate','exit','transition','whileHover','whileTap','variants','layout'].includes(k))
    );
    return React.createElement(tag, { ...clean, ref }, children);
  })
});
export { motion };
export const AnimatePresence = ({ children }) => children;
export default { motion, AnimatePresence };
