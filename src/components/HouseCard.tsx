import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Bed, Bath, Ruler, Heart } from 'lucide-react';
import { useState } from 'react';
import type { House } from '../lib/types';
import { formatPrice, neighborhoodFromAddress } from '../lib/format';
import { getFavorites, toggleFavorite } from '../lib/favorites';

interface Props {
  house: House;
  index?: number;
}

export default function HouseCard({ house, index = 0 }: Props) {
  const [fav, setFav] = useState(() => getFavorites().includes(house.id));
  const booked = house.status === 'booked';

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.06, 0.3), ease: [0.16, 1, 0.3, 1] }}
      className="group relative"
    >
      <Link
        to={`/residences/${house.id}`}
        className="block rounded-2xl overflow-hidden bg-white shadow-lg hover:shadow-2xl transition-all duration-500 border border-black/5 hover:-translate-y-1"
      >
        <div className="relative h-64 md:h-72 overflow-hidden bg-brand-surface">
          <img
            src={house.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1600&auto=format&fit=crop'}
            alt={house.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

          <div className="absolute top-4 left-4 flex gap-2">
            <span
              className={`text-[11px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full backdrop-blur ${
                booked ? 'bg-white/85 text-brand-dark' : 'bg-brand-accent text-white'
              }`}
            >
              {booked ? 'Booked' : 'Available'}
            </span>
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
            <span className="text-white text-xl md:text-2xl font-serif font-semibold drop-shadow">
              {formatPrice(house.price)}
            </span>
          </div>
        </div>

        <div className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-brand-accent font-semibold mb-1">
                {neighborhoodFromAddress(house.address)}
              </p>
              <h3 className="font-serif text-xl md:text-2xl font-semibold text-brand-dark leading-snug group-hover:text-brand-accent transition-colors">
                {house.title}
              </h3>
            </div>
            <div className="flex items-center text-brand-dark/50 text-sm gap-1.5 shrink-0 mt-1">
              <MapPin size={14} />
              <span className="max-w-[130px] truncate">{house.address}</span>
            </div>
          </div>

          <div className="flex items-center gap-5 mt-5 pt-4 border-t border-black/5 text-brand-dark/70 text-sm">
            <span className="flex items-center gap-1.5"><Bed size={16} className="text-brand-accent" /> {house.bedrooms} bd</span>
            <span className="flex items-center gap-1.5"><Bath size={16} className="text-brand-accent" /> {house.bathrooms} ba</span>
            {house.sizeSqm ? (
              <span className="flex items-center gap-1.5"><Ruler size={16} className="text-brand-accent" /> {house.sizeSqm} m²</span>
            ) : null}
          </div>
        </div>
      </Link>

      {/* Favorite toggle */}
      <button
        onClick={(e) => {
          e.preventDefault();
          setFav(toggleFavorite(house.id).includes(house.id));
        }}
        aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
        className={`absolute top-4 right-4 p-2.5 rounded-full backdrop-blur transition-all duration-300 ${
          fav ? 'bg-brand-accent text-white' : 'bg-white/80 text-brand-dark hover:bg-white'
        } shadow-lg`}
      >
        <Heart size={16} fill={fav ? 'currentColor' : 'none'} />
      </button>
    </motion.div>
  );
}
