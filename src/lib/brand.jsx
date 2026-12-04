import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { brandById, brandVars, DEFAULT_BRAND } from './brands.js';

// The active brand drives the whole interface: CSS variables on <html>, the logo, the name and the tab icon.
// - On the home page it is the brand chosen in the brand picker (remembered on this device).
// - On an event's organizer or guest page it is the brand saved with that event.
const BrandContext = createContext(null);
const STORE = 'rsvp.brand';

function storedBrand() {
  try { return brandById(localStorage.getItem(STORE)).id; } catch { return DEFAULT_BRAND.id; }
}

export function BrandProvider({ children }) {
  const [chosenId, setChosenId] = useState(storedBrand);
  const [eventBrandId, setEventBrandId] = useState(null);
  const brand = brandById(eventBrandId ?? chosenId);

  useLayoutEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(brandVars(brand))) root.style.setProperty(k, v);
    root.dataset.brand = brand.id;
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.href = brand.logo;
  }, [brand]);

  const choose = useCallback(id => {
    const b = brandById(id);
    setChosenId(b.id);
    try { localStorage.setItem(STORE, b.id); } catch { /* storage unavailable */ }
  }, []);

  const value = useMemo(() => ({ brand, chosen: brandById(chosenId), choose, setEventBrandId }), [brand, chosenId, choose]);
  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export const useBrand = () => useContext(BrandContext).brand;

// [chosen brand, choose(id)] for the brand picker
export function useBrandChoice() {
  const { chosen, choose } = useContext(BrandContext);
  return [chosen, choose];
}

// Pages about one event show that event's brand while they are open.
// Pass undefined while the event is loading.
export function useEventBrand(brandId) {
  const { setEventBrandId } = useContext(BrandContext);
  useLayoutEffect(() => {
    if (brandId === undefined) return undefined;
    setEventBrandId(brandById(brandId).id);
    return () => setEventBrandId(null);
  }, [brandId, setEventBrandId]);
}
