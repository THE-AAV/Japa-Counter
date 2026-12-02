import { useState } from 'react';
import durgaAvatar from '../assets/deities/durga.svg';
import ganeshaAvatar from '../assets/deities/ganesha.svg';
import hanumanAvatar from '../assets/deities/hanuman.svg';
import krishnaAvatar from '../assets/deities/krishna.svg';
import ramaAvatar from '../assets/deities/rama.svg';
import shivaAvatar from '../assets/deities/shiva.svg';
import { DeityId } from '../types/mala';

export const DEITY_AVATAR_IMAGES: Record<DeityId, string> = {
  shiva: shivaAvatar,
  krishna: krishnaAvatar,
  rama: ramaAvatar,
  durga: durgaAvatar,
  ganesha: ganeshaAvatar,
  hanuman: hanumanAvatar,
};

interface DeityAvatarProps {
  deityId: DeityId;
  sizeClass?: string;
  className?: string;
}

function DeityMedallionSvg({ deityId }: { deityId: DeityId }) {
  switch (deityId) {
    case 'shiva':
      // Crescent Moon & Trishul
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <path
            d="M24 8v30M17 15c0 4 3 6.5 7 6.5s7-2.5 7-6.5M17 15l-1.5 2M31 15l1.5 2"
            stroke="#f4be64"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M29 10.5a5.5 5.5 0 0 1-6.5 5.3 4.5 4.5 0 0 0 6.5-5.3z"
            fill="#ff9b57"
          />
          <path d="M18 30h12M19 33.5h10" stroke="#ff9b57" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'krishna':
      // Bansuri Flute & Peacock Feather
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <ellipse cx="26" cy="14" rx="6" ry="7.5" fill="none" stroke="#f4be64" strokeWidth="1.8" />
          <circle cx="26" cy="13.5" r="2.6" fill="#ff9b57" />
          <path d="M10 31L38 22" stroke="#f4be64" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="19" cy="28" r="1.1" fill="#12100E" />
          <circle cx="24" cy="26.4" r="1.1" fill="#12100E" />
          <circle cx="29" cy="24.8" r="1.1" fill="#12100E" />
          <path d="M26 21.5c0-4 2-7 5-9" stroke="#ff9b57" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'rama':
      // Kodanda Bow & Arrow with Vaishnava Tilak
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <path
            d="M17 10c7 4 11 10 11 14s-4 10-11 14"
            stroke="#f4be64"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <line x1="17" y1="10" x2="17" y2="38" stroke="#baa899" strokeWidth="1.2" />
          <line x1="13" y1="24" x2="36" y2="24" stroke="#ff9b57" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 20.5L37 24l-5 3.5" stroke="#ff9b57" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'durga':
      // Sacred Lotus & Shakti Flame
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <path
            d="M24 11c-3.5 5-5 9-5 13 0 3.2 2.2 5.5 5 5.5s5-2.3 5-5.5c0-4-1.5-8-5-13z"
            fill="#ff9b57"
          />
          <path
            d="M19 27c-4-1-8-4-9-8 4 0 7 2 9 5M29 27c4-1 8-4 9-8-4 0-7 2-9 5"
            stroke="#f4be64"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path d="M13 33c4 2.5 18 2.5 22 0" stroke="#f4be64" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'ganesha':
      // Sacred Om / Ganesha Tilak Motif
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <path
            d="M15 18c2.5-3.5 7.5-3.5 9.5 0 1.5 2.5-1 5.5-4.5 6 4.5.5 7 3.5 6 7-1 3.5-5 5-9 3.5"
            stroke="#f4be64"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M25.5 24c4-1 8 1.5 8 6 0 4.5-3 7-6 7.5"
            stroke="#ff9b57"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M22 12c2.5 2 5.5 2 8 0" stroke="#f4be64" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="26" cy="9.5" r="1.6" fill="#ff9b57" />
        </svg>
      );
    case 'hanuman':
      // Gada (Mace) & Rising Surya
      return (
        <svg viewBox="0 0 48 48" className="w-3/4 h-3/4" aria-hidden="true">
          <circle cx="24" cy="18" r="6.5" fill="none" stroke="#f4be64" strokeWidth="2" />
          <path d="M24 9v2M14 18h-2M36 18h-2M17 11.5l1.5 1.5M31 11.5l-1.5 1.5" stroke="#ff9b57" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="24" cy="31" rx="5.5" ry="7" fill="#ff9b57" fillOpacity="0.85" stroke="#f4be64" strokeWidth="1.6" />
          <line x1="24" y1="18" x2="24" y2="25" stroke="#f4be64" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function DeityAvatar({ deityId, sizeClass = 'w-10 h-10', className = '' }: DeityAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const imgSrc = DEITY_AVATAR_IMAGES[deityId];

  if (imgSrc && !imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden bg-[#1f1b17] border border-[#e87a35]/50 shadow-sm shrink-0 ${className}`}
      >
        <img
          src={imgSrc}
          alt={`${deityId} devotional avatar`}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br from-[#28231d] via-[#181512] to-[#0c0a08] border border-[#f4be64]/45 flex items-center justify-center shrink-0 shadow-sm ${className}`}
    >
      <DeityMedallionSvg deityId={deityId} />
    </div>
  );
}
