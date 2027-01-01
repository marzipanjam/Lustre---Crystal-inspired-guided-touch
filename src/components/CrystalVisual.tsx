import React, { useEffect, useState } from 'react';
import { CrystalCard } from '../types';
import { CRYSTAL_SWIRL_PHOTOS } from '../data/crystalPhotos';
import { useCrystalVisualStyle } from '../context/CrystalVisualContext';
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
  const visualStyle = useCrystalVisualStyle();
  const [imgFailed, setImgFailed] = useState(false);

  const swirlUrl = CRYSTAL_SWIRL_PHOTOS[card.id];
  const activeUrl = visualStyle === 'swirl' ? swirlUrl : card.imageUrl;

  useEffect(() => {
    setImgFailed(false);
  }, [card.id, activeUrl, visualStyle]);

  const useStaticAsset = Boolean(activeUrl) && !imgFailed;
  const resolution = mode === 'thumb' ? 128 : 340;
  const visualSignature = `${card.id}|${resolution}|${card.crystalVisual.shape}|${card.crystalVisual.primaryHex}|${card.crystalVisual.secondaryHex}|${card.crystalVisual.highlightHex}|${card.crystalVisual.veinHex ?? ''}`;

  const [fallbackUrl, setFallbackUrl] = useState<string>(() =>
    useStaticAsset ? '' : renderPhotorealisticCrystal(card, resolution)
  );

  useEffect(() => {
    if (useStaticAsset) return;
    setFallbackUrl(renderPhotorealisticCrystal(card, resolution));
  }, [useStaticAsset, visualSignature, card, resolution]);

  const src = useStaticAsset ? activeUrl! : fallbackUrl;
  const altText =
    visualStyle === 'swirl'
      ? `${card.stoneName} black-and-white macro crystal with three-color swirl gradient`
      : `${card.stoneName} three-color vector wireframe crystal`;

  if (mode === 'backdrop') {
    return (
      <div
        className={`pointer-events-none select-none flex items-center justify-center opacity-[0.16] ${className}`}
        aria-hidden="true"
      >
        {src && (
          <img
            src={src}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-64 h-64 sm:w-72 sm:h-72 object-contain"
          />
        )}
      </div>
    );
  }

  if (mode === 'thumb') {
    // Transparent container — keeps wireframe strictly inside its diecut silhouette
    // and lets B&W macro swirls float cleanly with no black square background.
    return (
      <div
        className={`relative overflow-visible flex items-center justify-center p-0.5 select-none ${className}`}
      >
        {src && (
          <img
            src={src}
            alt={altText}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
          />
        )}
      </div>
    );
  }

  // Hero mode: uncropped transparent diecut wireframe OR floating B&W 3-color macro swirl
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <div className="relative w-60 h-60 sm:w-68 sm:h-68 flex items-center justify-center">
        {src && (
          <img
            src={src}
            alt={altText}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain"
          />
        )}
      </div>
    </div>
  );
};
