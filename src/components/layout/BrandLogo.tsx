// Loads /public/logo.png on a white background; falls back to "Laundry Legend" text
import { useState } from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  const [imageMissing, setImageMissing] = useState(false);

  return (
    <div
      className={`flex items-center justify-center rounded-xl bg-white shadow-sm ${
        compact ? 'h-10 w-10 p-1' : 'h-11 w-full px-3 py-1.5'
      }`}
    >
      {!imageMissing ? (
        <img
          src="/logo.png"
          alt="Laundry Legend"
          className="h-full w-auto max-w-full object-contain"
          onError={() => setImageMissing(true)}
        />
      ) : compact ? (
        <span className="text-sm font-bold tracking-tight text-brand-dark">LL</span>
      ) : (
        <span className="text-base font-bold tracking-tight text-brand-dark whitespace-nowrap">
          Laundry <span className="text-brand">Legend</span>
        </span>
      )}
    </div>
  );
}
