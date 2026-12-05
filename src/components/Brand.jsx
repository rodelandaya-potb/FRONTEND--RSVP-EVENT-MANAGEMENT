import { useState } from 'react';
import { useBrand } from '../lib/brand.jsx';

// The active brand's official logo, exactly as supplied, on a white tile so it reads on dark and
// light backgrounds, with the company name beside it. If the logo file is missing, only the name shows.
// textClass: extra classes for the name block, e.g. to hide it on small screens.
export default function Brand({ size = 'size-14', light = false, sub = '', textClass = '' }) {
  const brand = useBrand();
  return <BrandMark key={brand.id} brand={brand} size={size} light={light} sub={sub} textClass={textClass} />;
}

function BrandMark({ brand, size, light, sub, textClass }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="flex min-w-0 items-center gap-3">
      {!failed && (
        <span className={`${size} block flex-none overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5`}>
          <img
            src={brand.logo}
            alt=""
            className="size-full object-contain"
            // The logo files have wide white margins; zoom in a little so the logo fills the tile
            style={{ transform: `scale(${brand.logoZoom ?? 1})` }}
            onError={() => setFailed(true)}
          />
        </span>
      )}
      <span className={`min-w-0 leading-tight ${textClass}`}>
        <span className={`block text-sm font-bold ${light ? 'text-white' : 'text-ink'}`}>{brand.name}</span>
        {sub && <span className={`block text-xs ${light ? 'text-white/65' : 'text-muted'}`}>{sub}</span>}
      </span>
    </span>
  );
}
