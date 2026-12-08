import React, { useState } from 'react';
import { Building2, Factory, Home, Hammer } from 'lucide-react';
import { ProjectCategory } from '../types/sega';

interface ArchitecturalVisualProps {
  title: string;
  category: ProjectCategory;
  location: string;
  imageUrl?: string;
  videoUrl?: string;
  compact?: boolean;
}

export const ArchitecturalVisual: React.FC<ArchitecturalVisualProps> = ({
  title,
  category,
  location,
  imageUrl,
  videoUrl,
  compact = false,
}) => {
  const [mediaError, setMediaError] = useState(false);

  if (videoUrl && !mediaError) {
    return (
      <div className="relative w-full h-full bg-[#1C2321] overflow-hidden">
        <video
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          onError={() => setMediaError(true)}
          className="w-full h-full object-cover"
        />
        <div className="pointer-events-none absolute top-3 left-3 bg-[#181E1C]/80 text-[#F8F7F4] px-2.5 py-1 text-[11px] font-mono tracking-wide rounded">
          Execução Real SEGA · Vídeo Time-Lapse
        </div>
      </div>
    );
  }

  if (imageUrl && !mediaError) {
    return (
      <div className="relative w-full h-full bg-[#EFECE6] overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setMediaError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const CategoryIcon =
    category === 'predio'
      ? Building2
      : category === 'galpao'
        ? Factory
        : category === 'casa'
          ? Home
          : Hammer;

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br from-[#2E3935] via-[#3E4D48] to-[#232B28] text-[#F8F7F4] flex flex-col justify-between overflow-hidden ${
        compact ? 'p-5' : 'p-7'
      }`}
    >
      {/* Architectural Grid Lines */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        viewBox="0 0 400 260"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id={`grid-${category}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E2DFD7" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="260" fill={`url(#grid-${category})`} />
        {category === 'predio' ? (
          <g stroke="#E2DFD7" strokeWidth="1.2" fill="none">
            <rect x="130" y="30" width="90" height="200" />
            <rect x="220" y="65" width="60" height="165" />
            <line x1="130" y1="60" x2="220" y2="60" />
            <line x1="130" y1="90" x2="220" y2="90" />
            <line x1="130" y1="120" x2="220" y2="120" />
            <line x1="130" y1="150" x2="220" y2="150" />
            <line x1="130" y1="180" x2="220" y2="180" />
            <line x1="220" y1="95" x2="280" y2="95" />
            <line x1="220" y1="125" x2="280" y2="125" />
            <line x1="220" y1="155" x2="280" y2="155" />
            <line x1="95" y1="230" x2="315" y2="230" strokeWidth="1.8" />
          </g>
        ) : (
          <g stroke="#E2DFD7" strokeWidth="1.2" fill="none">
            <polygon points="80,145 200,75 320,145" />
            <rect x="100" y="145" width="200" height="80" />
            <line x1="150" y1="145" x2="150" y2="225" />
            <line x1="250" y1="145" x2="250" y2="225" />
            <line x1="70" y1="225" x2="330" y2="225" strokeWidth="1.8" />
          </g>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs text-[#D5D1C8]">
        <span className="font-mono tracking-wider uppercase">SEGA Projeto Estrutural</span>
        <CategoryIcon className="w-4 h-4 text-[#D5D1C8]" />
      </div>

      <div className="relative z-10 mt-auto pt-8">
        <p className="text-xs text-[#C4C9C6] mb-1">{location}</p>
        <p className="font-display text-xl font-semibold text-white leading-snug line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
};
