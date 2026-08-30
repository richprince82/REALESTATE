import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import HouseCard from '../components/HouseCard';
import { useHouses, useSettings } from '../lib/hooks';
import { formatPrice, neighborhoodFromAddress } from '../lib/format';

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '45%']);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  const { houses, loading } = useHouses();
  const { settings } = useSettings();
  const featured = houses.slice(0, 3);

  const neighborhoods = Array.from(
    new Set(houses.map((h) => neighborhoodFromAddress(h.address))),
  ).slice(0, 3);

  return (
    <div className="relative w-full">
      {/* ---------------------------------------------------------- HERO */}
      <div ref={containerRef} className="relative h-screen overflow-hidden bg-brand-dark flex items-center justify-center">
        <motion.div className="absolute inset-0 z-0" style={{ y, opacity }}>
          <img
            src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop"
            alt="Luxury architecture"
            className="w-full h-full object-cover opacity-60 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-dark/40 via-transparent to-brand-light" />
        </motion.div>

        <div className="relative z-10 container mx-auto px-6 md:px-12 flex flex-col items-center text-center mt-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="text-brand-accent text-sm md:text-base font-semibold tracking-widest uppercase mb-6 block">
              Curated Masterpieces
            </span>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif font-bold text-white mb-8 leading-[1.05]">
              Redefining <br /> <span className="italic font-light">Luxury</span> Living.
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto mb-12 font-light">
              Discover an exclusive portfolio of extraordinary properties, selected for the most
              discerning individuals.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/residences"
                className="glass hover:bg-white text-brand-dark px-8 py-4 rounded-full font-medium transition-all duration-300 flex items-center group"
              >
                Explore Collection
                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
              </Link>
              <Link
                to="/neighborhoods"
                className="text-white/85 hover:text-white px-8 py-4 rounded-full font-medium transition-colors border border-white/25 hover:border-white/60"
              >
                Explore by Area
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ---------------------------------------------------- FEATURED */}
      <section className="py-24 md:py-32 bg-brand-light relative z-20">
        <div className="container mx-auto px-6 md:px-12">
          <div className="flex justify-between items-end mb-14">
            <div>
              <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">The Portfolio</p>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-brand-dark mb-4">Featured Residences</h2>
              <p className="text-brand-dark/60 max-w-lg font-light">
                A first look at our newest acquisitions, featuring unparalleled architectural
                design and prime locations.
              </p>
            </div>
            <Link
              to="/residences"
              className="hidden md:flex items-center text-brand-dark font-medium group hover:text-brand-accent transition-colors"
            >
              All residences <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-accent" />
            </div>
          ) : houses.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-96 bg-white rounded-2xl border border-black/10 text-center px-6 shadow-sm">
              <MapPin size={48} className="text-brand-dark/25 mb-6" />
              <h3 className="text-2xl font-serif font-bold text-brand-dark mb-4">
                Our portfolio is being curated
              </h3>
              <p className="text-brand-dark/60 max-w-md mx-auto mb-8 font-light">
                We are currently preparing an exclusive selection of properties. Our commissioners
                are acquiring the finest real estate on the market.
              </p>
              <Link
                to="/contact"
                className="bg-brand-dark hover:bg-brand-accent text-white px-8 py-3 rounded-full font-medium transition-colors"
              >
                Contact a Commissioner
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featured.map((house, i) => (
                <HouseCard key={house.id} house={house} index={i} />
              ))}
            </div>
          )}

          {!loading && houses.length > 3 && (
            <div className="text-center mt-12 md:hidden">
              <Link
                to="/residences"
                className="inline-flex items-center bg-brand-dark text-white px-8 py-3 rounded-full font-medium hover:bg-brand-accent transition-colors"
              >
                View all residences <ArrowRight className="ml-2" size={18} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------- NEIGHBORHOODS */}
      <section className="py-24 md:py-32 bg-white relative z-20">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">Explore by Area</p>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-brand-dark mb-6">Exclusive Neighborhoods</h2>
            <p className="text-lg text-brand-dark/60 font-light">
              Discover the prestigious enclaves and vibrant communities where our residences are
              located — mapped and live.
            </p>
          </div>

          {loading ? (
            <div className="h-64 animate-pulse bg-brand-dark/5 rounded-2xl" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {neighborhoods.map((name, i) => {
                const local = houses.filter((h) => neighborhoodFromAddress(h.address) === name);
                return (
                  <Link
                    key={name}
                    to={`/neighborhoods?area=${encodeURIComponent(name)}`}
                    className="group relative h-72 rounded-2xl overflow-hidden border border-black/5 shadow-md"
                  >
                    <img
                      src={`https://images.unsplash.com/photo-${['1512917774080-9991f1c4c750', '1600596542815-ffad4c1539a9', '1600607687939-ce8a6c25118c', '1542718610-a1d656d1884c', '1512915922686-57c11dde9b6b', '1533106497176-45ae19e68ba2'][i % 6]}?q=80&w=1600&auto=format&fit=crop`}
                      alt={name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-brand-dark/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                      <h3 className="font-serif text-2xl font-semibold">{name}</h3>
                      <p className="text-sm text-white/70 mt-1">
                        {local.length} residence{local.length === 1 ? '' : 's'} · from {formatPrice(Math.min(...local.map((h) => h.price)))}
                      </p>
                      <p className="text-xs mt-3 text-brand-accent font-semibold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                        Explore area →
                      </p>
                    </div>
                  </Link>
                );
              })}
              <Link
                to="/neighborhoods"
                className="h-72 rounded-2xl border-2 border-dashed border-brand-dark/15 flex flex-col items-center justify-center text-brand-dark/50 hover:border-brand-accent hover:text-brand-accent transition-colors gap-2"
              >
                <MapPin size={28} />
                <span className="font-medium">View full map</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* --------------------------------------------------------- ABOUT */}
      <section className="py-24 md:py-32 bg-brand-dark text-white relative z-20">
        <div className="container mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center gap-16">
          <div className="flex-1">
            <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">The House of MOVEXA</p>
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6">The MOVEXA Standard</h2>
            <p className="text-lg text-white/70 mb-8 font-light leading-relaxed">
              Founded on the principles of discretion, excellence and unparalleled service, MOVEXA
              curates only the most extraordinary real-estate opportunities worldwide. Our
              commissioners are dedicated to matching discerning clients with properties that
              exceed their expectations.
            </p>
            <Link
              to="/about"
              className="text-brand-accent font-medium hover:text-white transition-colors flex items-center w-max group"
            >
              Learn more about us
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
            </Link>
          </div>
          <div className="flex-1 w-full">
            <div className="relative h-96 rounded-2xl overflow-hidden shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070"
                alt="MOVEXA residence"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/60 to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- CONTACT */}
      <section className="py-24 md:py-32 bg-brand-light relative z-20">
        <div className="container mx-auto px-6 md:px-12 text-center max-w-3xl">
          <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">Private Consultations</p>
          <h2 className="text-4xl md:text-5xl font-serif font-bold text-brand-dark mb-6">
            Speak with a Commissioner
          </h2>
          <p className="text-lg text-brand-dark/60 font-light mb-10">
            {settings?.commissionerContactInfo?.name ?? 'Our experts'} are available for private
            consultations — viewings by appointment.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center bg-brand-dark hover:bg-brand-accent text-white px-10 py-4 rounded-full font-medium transition-colors group"
          >
            Start a conversation
            <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
