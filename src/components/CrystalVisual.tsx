import React, { useEffect, useState } from 'react';
import { CrystalCard } from '../types';
import { renderPhotorealisticCrystal } from '../utils/crystalRenderer';

interface CrystalVisualProps {
  card: CrystalCard;
  mode?: 'hero' | 'backdrop' | 'thumb';
  className?: string;
}

export const CrystalVisual: React.FC<CrystalVisualProps> = ({
  card,
  mode = 'hero',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Reset image failure state whenever the card changes
  useEffect(() => {
    setImgFailed(false);
  }, [card.id, card.imageUrl]);

  const useStaticPhoto = Boolean(card.imageUrl) && !imgFailed;
  const resolution = mode === 'thumb' ? 128 : 340;
  const visualSignature = `${card.id}|${resolution}|${card.crystalVisual.shape}|${card.crystalVisual.primaryHex}|${card.crystalVisual.secondaryHex}|${card.crystalVisual.highlightHex}|${card.crystalVisual.veinHex ?? ''}`;

  const [fallbackUrl, setFallbackUrl] = useState<string>(() =>
    useStaticPhoto ? '' : renderPhotorealisticCrystal(card, resolution)
  );

  useEffect(() => {
    if (useStaticPhoto) return;
    setFallbackUrl(renderPhotorealisticCrystal(card, resolution));
  }, [useStaticPhoto, visualSignature, card, resolution]);

  const src = useStaticPhoto ? card.imageUrl! : fallbackUrl;

  if (mode === 'backdrop') {
    return (
      <div
        className={`pointer-events-none select-none flex items-center justify-center opacity-30 ${className}`}
        aria-hidden="true"
      >
        {src && (
          <img
            src={src}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-64 h-64 sm:w-72 sm:h-72 object-cover rounded-full blur-[0.3px] mix-blend-multiply dark:mix-blend-screen"
            style={{
              maskImage: 'radial-gradient(circle, black 46%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(circle, black 46%, transparent 75%)',
            }}
          />
        )}
      </div>
    );
  }

  if (mode === 'thumb') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl shadow-[0_6px_16px_-6px_rgba(0,0,0,0.22)] ring-1 ring-black/5 dark:ring-white/10 flex items-center justify-center select-none ${className}`}
      >
        {src && (
          <img
            src={src}
            alt={`${card.stoneName} crystal photographed on stone table`}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
    );
  }

  // Hero mode: unified macro studio stone-on-table circular vignette frame
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <div
        className="absolute inset-0 rounded-full blur-2xl opacity-50 transition-colors duration-700 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${card.crystalVisual.highlightHex}55 0%, transparent 70%)`,
        }}
      />
      <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full overflow-hidden shadow-[0_18px_42px_-16px_rgba(0,0,0,0.3)] dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.7)] ring-1 ring-black/6 dark:ring-white/12">
        {src && (
          <img
            src={src}
            alt={`${card.stoneName} studio macro photograph`}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-[1.03]"
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 62%, rgba(0,0,0,0.12) 100%)',
          }}
        />
      </div>
    </div>
  );
};
