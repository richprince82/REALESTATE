import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';
import { motion } from 'framer-motion';
import {
  MapPin,
  Bed,
  Bath,
  Ruler,
  Check,
  Calendar,
  Phone,
  Mail,
  User,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Heart,
} from 'lucide-react';
import { db, auth } from '../firebase';
import PropertyMap from '../components/PropertyMap';
import { useSettings } from '../lib/hooks';
import { formatFullPrice, neighborhoodFromAddress } from '../lib/format';
import { getFavorites, toggleFavorite } from '../lib/favorites';
import type { House } from '../lib/types';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop';

export default function Listing() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();

  const [house, setHouse] = useState<House | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState('');

  const [fav, setFav] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchHouse = async () => {
      if (!id) return;
      setLoading(true);
      const docRef = doc(db, 'houses', id);
      const docSnap = await getDoc(docRef);
      if (!cancelled) {
        if (docSnap.exists()) {
          const data = { id: docSnap.id, ...docSnap.data() } as House;
          setHouse(data);
          setFav(getFavorites().includes(data.id));
          // Record a page view (non-fatal).
          const source =
            auth.currentUser && auth.currentUser.email ? 'signed-in' : 'anonymous';
          try {
            await addDoc(collection(db, 'visits'), {
              houseId: id,
              timestamp: new Date().toISOString(),
              source,
            });
          } catch {
            /* analytics is best-effort */
          }
        }
        setLoading(false);
      }
    };
    void fetchHouse();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const images = useMemo(() => (house?.images?.length ? house.images : [FALLBACK_IMG]), [house]);
  const contact = house?.commissionerContact ?? settings?.commissionerContactInfo;

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!house) return;
    setSubmitting(true);
    setError('');
    try {
      await addDoc(collection(db, 'inquiries'), {
        name,
        email,
        phone: phone || null,
        message:
          message.trim() ||
          `Private viewing request for ${house.title} (${house.address}).`,
        houseId: house.id,
        status: 'new',
        createdAt: new Date().toISOString(),
      });
      setBooked(true);
    } catch (err) {
      console.error('Booking error:', err);
      setError('Something went wrong submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-light pt-40 flex justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-accent" />
      </div>
    );
  }

  if (!house) {
    return (
      <div className="min-h-screen bg-brand-light pt-40 pb-24 text-center px-6">
        <p className="font-serif text-3xl text-brand-dark mb-4">Property not found</p>
        <p className="text-brand-dark/60 mb-8">This residence may have been removed from the portfolio.</p>
        <Link to="/residences" className="bg-brand-dark text-white px-8 py-3 rounded-full font-medium hover:bg-brand-accent transition-colors">
          Back to Residences
        </Link>
      </div>
    );
  }

  const prevImg = () => setActiveImg((i) => (i - 1 + images.length) % images.length);
  const nextImg = () => setActiveImg((i) => (i + 1) % images.length);

  return (
    <div className="min-h-screen bg-brand-light pb-24">
      {/* ---------------------------------------------------------- HERO */}
      <div className="relative h-[55vh] md:h-[72vh] w-full overflow-hidden">
        <motion.img
          key={activeImg}
          initial={{ opacity: 0.4, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          src={images[activeImg]}
          alt={house.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/10 to-transparent" />

        {/* Gallery arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImg}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/15 backdrop-blur text-white hover:bg-white/30 transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              onClick={nextImg}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/15 backdrop-blur text-white hover:bg-white/30 transition-colors"
              aria-label="Next image"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}

        <Link
          to="/residences"
          className="absolute top-6 left-6 flex items-center gap-2 text-white/85 hover:text-white bg-brand-dark/40 backdrop-blur rounded-full px-4 py-2 text-sm transition-colors"
        >
          <ArrowLeft size={16} /> Portfolio
        </Link>

        <button
          onClick={() => setFav(toggleFavorite(house.id).includes(house.id))}
          aria-label="Toggle favorite"
          className={`absolute top-6 right-6 p-3 rounded-full backdrop-blur transition-all ${
            fav ? 'bg-brand-accent text-white' : 'bg-white/20 text-white hover:bg-white/35'
          }`}
        >
          <Heart size={18} fill={fav ? 'currentColor' : 'none'} />
        </button>

        <div className="absolute bottom-0 left-0 w-full p-8 md:p-16 text-white container mx-auto">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span
                className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest ${
                  house.status === 'booked' ? 'bg-white/85 text-brand-dark' : 'bg-brand-accent text-white'
                }`}
              >
                {house.status === 'booked' ? 'Booked' : 'Available'}
              </span>
              <span className="flex items-center text-white/85 text-sm gap-1.5">
                <MapPin size={15} /> {house.address}
              </span>
              {house.isDemo && (
                <span className="text-[10px] uppercase tracking-widest bg-white/15 rounded-full px-3 py-1">Demo</span>
              )}
            </div>
            <h1 className="text-4xl md:text-6xl font-serif font-bold mb-3">{house.title}</h1>
            <p className="text-3xl md:text-4xl font-light text-white/90">{formatFullPrice(house.price)}</p>
          </motion.div>
        </div>
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="container mx-auto px-6 md:px-12 -mt-12 relative z-10">
          <div className="flex gap-3 overflow-x-auto pb-2">
            {images.map((src, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`shrink-0 w-24 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                  activeImg === i ? 'border-brand-accent shadow-lg' : 'border-white/40 opacity-70 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="container mx-auto px-6 md:px-12 mt-14 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* ------------------------------------------------ MAIN COLUMN */}
        <div className="lg:col-span-2 space-y-12">
          <section>
            <p className="text-brand-accent text-xs font-semibold tracking-[0.25em] uppercase mb-3">
              {neighborhoodFromAddress(house.address)}
            </p>
            <h2 className="text-2xl md:text-3xl font-serif font-bold mb-5 text-brand-dark">About this residence</h2>
            <p className="text-brand-dark/70 text-lg leading-relaxed font-light">{house.description}</p>
          </section>

          {/* Specs */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-y border-brand-dark/10">
            {[
              { icon: Bed, label: 'Bedrooms', value: house.bedrooms },
              { icon: Bath, label: 'Bathrooms', value: house.bathrooms },
              { icon: Ruler, label: 'Living area', value: house.sizeSqm ? `${house.sizeSqm} m²` : '—' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex flex-col">
                <span className="text-brand-dark/45 text-xs mb-1.5 uppercase tracking-widest">{label}</span>
                <span className="text-2xl font-serif font-medium flex items-center gap-2 text-brand-dark">
                  <Icon size={22} className="text-brand-accent" /> {value}
                </span>
              </div>
            ))}
          </section>

          {/* Amenities */}
          {house.amenities && house.amenities.length > 0 && (
            <section>
              <h2 className="text-2xl font-serif font-bold mb-6 text-brand-dark">Amenities</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {house.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center text-brand-dark/75 bg-white rounded-xl border border-black/5 px-4 py-3 shadow-sm"
                  >
                    <Check size={17} className="text-brand-accent mr-3 shrink-0" />
                    {amenity}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Videos */}
          {house.videos && house.videos.length > 0 && (
            <section>
              <h2 className="text-2xl font-serif font-bold mb-6 text-brand-dark">Walkthrough</h2>
              <div className="space-y-4">
                {house.videos.map((v) => (
                  <video key={v} src={v} controls className="w-full rounded-2xl border border-black/10" />
                ))}
              </div>
            </section>
          )}

          {/* Map */}
          <section>
            <h2 className="text-2xl font-serif font-bold mb-6 text-brand-dark">Location</h2>
            <PropertyMap houses={[house]} className="h-[380px]" fit={false} />
            <p className="mt-3 text-sm text-brand-dark/55 flex items-center gap-1.5">
              <MapPin size={14} className="text-brand-accent" /> {house.address}
            </p>
          </section>
        </div>

        {/* ----------------------------------------------- SIDEBAR */}
        <div className="space-y-8">
          {/* Book a visit */}
          <div className="sticky top-28 space-y-8">
            <div className="glass p-7 rounded-2xl border border-black/5 shadow-xl">
              <h3 className="text-xl font-serif font-bold mb-1.5 text-brand-dark">Book a Private Viewing</h3>
              <p className="text-brand-dark/55 text-sm mb-6">
                Request a tour with the commissioner — replies within one business day.
              </p>

              {booked ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-green-50 text-green-800 p-6 rounded-xl border border-green-200 text-center"
                >
                  <Check size={40} className="mx-auto mb-3 text-green-500" />
                  <h4 className="font-bold mb-1.5">Request received</h4>
                  <p className="text-sm">
                    Thank you, {name.split(' ')[0] || 'friend'}. The commissioner will contact you
                    at {email} to confirm your viewing.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleBooking} className="space-y-3.5">
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="text"
                      placeholder="Full name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="email"
                      placeholder="Email address"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div className="relative">
                    <Phone size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="tel"
                      placeholder="Phone (optional)"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="text"
                      placeholder="Preferred date (optional)"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>

                  {error && (
                    <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-brand-dark hover:bg-brand-accent text-white font-medium py-4 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {submitting && <Loader2 size={16} className="animate-spin" />}
                    Request Viewing
                  </button>
                </form>
              )}
            </div>

            {/* Commissioner */}
            <div className="bg-brand-dark text-white p-7 rounded-2xl shadow-xl">
              <h4 className="font-serif text-lg font-semibold mb-4 text-brand-accent">Your Commissioner</h4>
              <p className="font-medium mb-1">{contact?.name ?? 'Richard Prince'}</p>
              <p className="text-white/50 text-sm mb-5 font-light">Private client services</p>
              <div className="space-y-2.5 text-sm text-white/75">
                {contact?.phone && (
                  <a href={`tel:${contact.phone}`} className="flex items-center gap-3 hover:text-white transition-colors">
                    <Phone size={15} className="text-brand-accent" /> {contact.phone}
                  </a>
                )}
                {contact?.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-3 hover:text-white transition-colors break-all">
                    <Mail size={15} className="text-brand-accent" /> {contact.email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
