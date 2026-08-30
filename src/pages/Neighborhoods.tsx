import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Building2 } from 'lucide-react';
import PropertyMap from '../components/PropertyMap';
import HouseCard from '../components/HouseCard';
import { useHouses } from '../lib/hooks';
import { formatPrice, neighborhoodFromAddress } from '../lib/format';
import type { House } from '../lib/types';

export default function Neighborhoods() {
  const { houses, loading } = useHouses();
  const [params, setParams] = useSearchParams();
  const selected = params.get('area') ?? '';

  const neighborhoods = useMemo(() => {
    const map = new Map<string, House[]>();
    for (const h of houses) {
      const name = neighborhoodFromAddress(h.address);
      map.set(name, [...(map.get(name) ?? []), h]);
    }
    return Array.from(map.entries())
      .map(([name, list]) => ({
        name,
        count: list.length,
        avgPrice: list.reduce((s, h) => s + (h.price || 0), 0) / list.length,
        minPrice: Math.min(...list.map((h) => h.price || 0)),
        houses: list,
      }))
      .sort((a, b) => b.count - a.count);
  }, [houses]);

  const active = neighborhoods.find((n) => n.name === selected) ?? null;
  const mapHouses = active ? active.houses : houses;
  const resultHouses = active ? active.houses : houses;

  const selectArea = (name: string) => {
    if (name === selected) {
      setParams({});
    } else {
      setParams({ area: name });
    }
  };

  return (
    <div className="min-h-screen bg-brand-light pt-28 pb-24">
      <div className="container mx-auto px-6 md:px-12">
        <div className="mb-10">
          <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">Explore by Area</p>
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-brand-dark mb-4">Neighborhoods</h1>
          <p className="text-brand-dark/60 max-w-xl font-light">
            Every residence mapped in real time. Select an area to focus the portfolio.
          </p>
        </div>

        {/* Map */}
        {loading ? (
          <div className="h-[420px] rounded-2xl bg-brand-dark/5 animate-pulse" />
        ) : mapHouses.length === 0 ? (
          <div className="h-[420px] rounded-2xl border border-black/10 bg-white flex flex-col items-center justify-center text-center px-6">
            <MapPin size={40} className="text-brand-dark/25 mb-4" />
            <h3 className="font-serif text-xl font-semibold text-brand-dark mb-2">No mapped residences yet</h3>
            <p className="text-brand-dark/55 font-light max-w-sm">
              Once listings with locations are added, they will appear on this map.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-black/10 shadow-xl">
            <PropertyMap houses={mapHouses} className="h-[440px] rounded-none border-0" />
          </div>
        )}

        {/* Area cards */}
        <div className="mt-12 mb-10">
          <h2 className="text-2xl md:text-3xl font-serif font-bold text-brand-dark mb-6">Areas in the portfolio</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {!loading &&
              neighborhoods.map((n) => (
                <button
                  key={n.name}
                  onClick={() => selectArea(n.name)}
                  className={`text-left rounded-2xl p-5 border transition-all duration-300 ${
                    active?.name === n.name
                      ? 'bg-brand-dark text-white border-brand-dark shadow-xl -translate-y-0.5'
                      : 'bg-white border-black/10 hover:border-brand-accent hover:shadow-lg'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Building2 size={20} className="text-brand-accent" />
                    {active?.name === n.name && (
                      <span className="text-[10px] uppercase tracking-widest text-brand-accent font-semibold">Selected</span>
                    )}
                  </div>
                  <h3 className={`font-serif text-lg font-semibold ${active?.name === n.name ? 'text-white' : 'text-brand-dark'}`}>
                    {n.name}
                  </h3>
                  <p className={`text-sm mt-1 ${active?.name === n.name ? 'text-white/60' : 'text-brand-dark/55'}`}>
                    {n.count} residence{n.count === 1 ? '' : 's'} · from {formatPrice(n.minPrice)}
                  </p>
                </button>
              ))}
          </div>
        </div>

        {/* Houses in selected area / all */}
        {!loading && resultHouses.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-brand-dark">
                {active ? `${active.name} residences` : 'All residences'}
              </h2>
              {active && (
                <button onClick={() => setParams({})} className="text-sm text-brand-accent font-medium hover:underline">
                  Clear area filter
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {resultHouses.map((house, i) => (
                <HouseCard key={house.id} house={house} index={i} />
              ))}
            </div>
          </>
        )}

        {!loading && active && active.houses.length === 0 && (
          <p className="text-brand-dark/55 text-center py-12">No residences listed in this area yet.</p>
        )}
      </div>
    </div>
  );
}
