import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, X, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import HouseCard from '../components/HouseCard';
import { useHouses, useSettings } from '../lib/hooks';
import { neighborhoodFromAddress } from '../lib/format';

type StatusFilter = 'all' | 'available' | 'booked';

export default function Residences() {
  const { houses, loading } = useHouses();
  const { settings } = useSettings();

  const [status, setStatus] = useState<StatusFilter>('all');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [minBeds, setMinBeds] = useState<number>(0);
  const [location, setLocation] = useState<string>('all');
  const [search, setSearch] = useState('');

  const locations = useMemo(
    () => Array.from(new Set(houses.map((h) => neighborhoodFromAddress(h.address)))).sort(),
    [houses],
  );

  const maxAvailablePrice = useMemo(
    () => Math.max(0, ...houses.map((h) => h.price ?? 0)),
    [houses],
  );

  const filtered = useMemo(() => {
    return houses.filter((h) => {
      if (status !== 'all' && h.status !== status) return false;
      if (maxPrice > 0 && (h.price ?? 0) > maxPrice) return false;
      if (minBeds > 0 && (h.bedrooms ?? 0) < minBeds) return false;
      if (location !== 'all' && neighborhoodFromAddress(h.address) !== location) return false;
      if (search && !`${h.title} ${h.address} ${(h.amenities ?? []).join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [houses, status, maxPrice, minBeds, location, search]);

  const hasActiveFilters =
    status !== 'all' || maxPrice > 0 || minBeds > 0 || location !== 'all' || search !== '';

  const clearFilters = () => {
    setStatus('all');
    setMaxPrice(0);
    setMinBeds(0);
    setLocation('all');
    setSearch('');
  };

  return (
    <div className="min-h-screen bg-brand-light pt-28 pb-24">
      <div className="container mx-auto px-6 md:px-12">
        {/* Header */}
        <div className="mb-12">
          <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">
            The Portfolio
          </p>
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-brand-dark mb-4">Residences</h1>
          <p className="text-brand-dark/60 max-w-xl font-light">
            {settings?.demoModeEnabled && (
              <span className="inline-block mr-2 text-[11px] uppercase tracking-widest bg-brand-accent/15 text-brand-accent border border-brand-accent/30 rounded-full px-3 py-1 font-semibold">
                Demo portfolio
              </span>
            )}
            A living portfolio, refreshed in real time from our current listings.
          </p>
        </div>

        {/* Filters */}
        <div className="glass rounded-2xl p-5 md:p-6 mb-10 border border-black/5 shadow-md">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-dark mb-4">
            <SlidersHorizontal size={16} className="text-brand-accent" />
            Refine your search
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-2">
              <Search size={16} className="absolute left-4 top-3.5 text-brand-dark/35" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, area or amenity…"
                className="w-full bg-white border border-black/10 rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent transition-colors"
              />
            </div>

            {/* Status */}
            <div className="flex rounded-xl border border-black/10 bg-white p-1 gap-1">
              {(['all', 'available', 'booked'] as StatusFilter[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`flex-1 text-xs font-medium capitalize rounded-lg py-2 transition-all ${
                    status === s ? 'bg-brand-dark text-white' : 'text-brand-dark/60 hover:text-brand-dark'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Location */}
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-white border border-black/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-accent transition-colors"
            >
              <option value="all">All areas</option>
              {locations.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>

            {/* Max price */}
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full bg-white border border-black/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-accent transition-colors"
            >
              <option value={0}>Any budget</option>
              {[5_000_000, 10_000_000, 15_000_000, 25_000_000, 40_000_000]
                .filter((p) => p < maxAvailablePrice || p === 5_000_000)
                .map((p) => (
                  <option key={p} value={p}>Under ${(p / 1_000_000).toFixed(0)}M</option>
                ))}
              <option value={Number.MAX_SAFE_INTEGER}>$40M+</option>
            </select>
          </div>

          {/* Bedrooms row */}
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-dark/50">Bedrooms</span>
            {[0, 1, 2, 3, 4, 5].map((b) => (
              <button
                key={b}
                onClick={() => setMinBeds(b)}
                className={`text-xs rounded-full px-3.5 py-1.5 transition-all border ${
                  minBeds === b
                    ? 'bg-brand-accent text-white border-brand-accent'
                    : 'bg-white text-brand-dark/60 border-black/10 hover:border-brand-accent'
                }`}
              >
                {b === 0 ? 'Any' : `${b}+`}
              </button>
            ))}
          </div>
        </div>

        {/* Results meta */}
        <div className="flex items-center justify-between mb-8">
          <p className="text-sm text-brand-dark/60">
            {loading ? 'Loading portfolio…' : `${filtered.length} residence${filtered.length === 1 ? '' : 's'}`}
          </p>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-sm text-brand-accent font-medium hover:underline"
            >
              <X size={14} /> Clear filters
            </button>
          )}
        </div>

        {/* Grid / states */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[420px] rounded-2xl bg-brand-dark/5 animate-pulse" />
            ))}
          </div>
        ) : houses.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 bg-white rounded-2xl border border-black/10 text-center px-6 shadow-sm">
            <MapPin size={48} className="text-brand-dark/25 mb-6" />
            <h3 className="text-2xl font-serif font-bold text-brand-dark mb-4">
              Our portfolio is being curated
            </h3>
            <p className="text-brand-dark/60 max-w-md mx-auto mb-8 font-light">
              We are preparing an exclusive selection of properties right now. Check back soon, or
              speak with a commissioner about off-market opportunities.
            </p>
            <Link
              to="/contact"
              className="bg-brand-dark hover:bg-brand-accent text-white px-8 py-3 rounded-full font-medium transition-colors"
            >
              Contact a Commissioner
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-72 bg-white rounded-2xl border border-black/10 text-center px-6"
          >
            <Search size={40} className="text-brand-dark/25 mb-4" />
            <h3 className="text-xl font-serif font-bold text-brand-dark mb-2">No matches</h3>
            <p className="text-brand-dark/60 max-w-sm font-light mb-6">
              Nothing in the current portfolio fits those criteria. Try widening your search.
            </p>
            <button
              onClick={clearFilters}
              className="text-brand-accent font-medium hover:underline"
            >
              Clear all filters
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((house, i) => (
              <HouseCard key={house.id} house={house} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
