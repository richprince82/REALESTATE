import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Gem, Handshake, Globe2 } from 'lucide-react';
import { useSettings } from '../lib/hooks';

const VALUES = [
  {
    icon: KeyRound,
    title: 'Discretion',
    text: 'Off-market access and quiet handling of every transaction. Our clients’ privacy is the foundation of our reputation.',
  },
  {
    icon: Gem,
    title: 'Excellence',
    text: 'Every residence is personally vetted — architecture, provenance and value — before it ever enters the portfolio.',
  },
  {
    icon: Handshake,
    title: 'Partnership',
    text: 'We work beside you from first viewing to final signature, with a single dedicated commissioner.',
  },
  {
    icon: Globe2,
    title: 'Global reach',
    text: 'From coastal California to the vineyards of Bordeaux, our network spans the world’s most desirable markets.',
  },
];

export default function About() {
  const { settings } = useSettings();
  const contact = settings?.commissionerContactInfo;

  return (
    <div className="min-h-screen bg-brand-light">
      {/* Hero */}
      <section className="relative h-[62vh] overflow-hidden bg-brand-dark flex items-end">
        <img
          src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=2070&auto=format&fit=crop"
          alt="MOVEXA residence"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/30 to-brand-dark/40" />
        <div className="relative z-10 container mx-auto px-6 md:px-12 pb-16 md:pb-24">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-4">The House of MOVEXA</p>
            <h1 className="text-4xl md:text-7xl font-serif font-bold text-white leading-tight">
              An uncommon standard<br />
              <span className="italic font-light">of living.</span>
            </h1>
          </motion.div>
        </div>
      </section>

      {/* Story */}
      <section className="py-24 md:py-32">
        <div className="container mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark mb-6">Founded on discernment</h2>
            <div className="space-y-5 text-brand-dark/70 text-lg font-light leading-relaxed">
              <p>
                MOVEXA began with a simple observation: the finest residences are rarely listed.
                They are held quietly, exchanged between those who know, and matched to the people
                who understand them. We built our practice around that truth.
              </p>
              <p>
                Today our commissioners represent a curated portfolio of architectural landmarks,
                coastal estates, alpine retreats and historic châteaux — each one vetted in person,
                photographed properly and priced with conviction.
              </p>
              <p>
                Whether you are acquiring a primary residence or growing a global collection, you
                will work with a single point of contact, an honest market perspective and
                discretion as standard.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center mt-10 bg-brand-dark hover:bg-brand-accent text-white px-8 py-4 rounded-full font-medium transition-colors group"
            >
              Meet your commissioner
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" size={18} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="h-64 rounded-2xl overflow-hidden">
              <img src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600" alt="" className="w-full h-full object-cover" />
            </div>
            <div className="h-64 rounded-2xl overflow-hidden mt-10">
              <img src="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=1600" alt="" className="w-full h-full object-cover" />
            </div>
            <div className="h-64 rounded-2xl overflow-hidden -mt-10">
              <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600" alt="" className="w-full h-full object-cover" />
            </div>
            <div className="h-64 rounded-2xl overflow-hidden">
              <img src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=1600" alt="" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">What we hold to</p>
            <h2 className="text-3xl md:text-5xl font-serif font-bold text-brand-dark mb-4">The MOVEXA standard</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map(({ icon: Icon, title, text }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="p-7 rounded-2xl border border-black/5 bg-brand-light hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="p-3 bg-brand-accent/15 rounded-xl w-max mb-5">
                  <Icon size={22} className="text-brand-accent" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-brand-dark mb-2">{title}</h3>
                <p className="text-brand-dark/60 text-sm font-light leading-relaxed">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Commissioner */}
      <section className="py-24 md:py-32 bg-brand-dark text-white">
        <div className="container mx-auto px-6 md:px-12 max-w-3xl text-center">
          <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-4">Your point of contact</p>
          <h2 className="text-3xl md:text-5xl font-serif font-bold mb-6">
            {contact?.name ?? 'Richard Prince'}
          </h2>
          <p className="text-white/65 font-light text-lg leading-relaxed mb-10 max-w-2xl mx-auto">
            A decade curating premium residences across three continents. Direct, unhurried and
            entirely on your side.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {contact?.phone && (
              <a
                href={`tel:${contact.phone}`}
                className="bg-brand-accent hover:bg-brand-accent/85 text-white px-8 py-4 rounded-full font-medium transition-colors"
              >
                {contact.phone}
              </a>
            )}
            <Link
              to="/contact"
              className="border border-white/25 hover:border-white/60 text-white px-8 py-4 rounded-full font-medium transition-colors"
            >
              Write a message
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
