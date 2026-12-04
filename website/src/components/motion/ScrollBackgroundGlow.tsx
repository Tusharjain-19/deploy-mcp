import React from 'react';

export const ScrollBackgroundGlow: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
      {/* Ambient Base Canvas (automatically inverts between Dark & Light themes) */}
      <div className="absolute inset-0 bg-[#000000] transition-colors duration-300" />

      {/* Subtle Micro Dot Texture */}
      <div className="absolute inset-0 dot-grid opacity-15 pointer-events-none" />
    </div>
  );
};
