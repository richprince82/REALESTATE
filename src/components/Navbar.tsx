import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Heart, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthUser } from '../lib/hooks';

const NAV_LINKS = [
  { to: '/residences', label: 'Residences' },
  { to: '/neighborhoods', label: 'Neighborhoods' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuthUser();
  const location = useLocation();
  const onDark = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close the mobile menu on navigation.
  useEffect(() => setIsOpen(false), [location.pathname]);

  return (
    <header
      className={`fixed w-full top-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'glass py-3 shadow-lg'
          : onDark
            ? 'bg-transparent py-6'
            : 'bg-brand-light/90 py-6 backdrop-blur'
      }`}
    >
      <div className="container mx-auto px-6 md:px-12 flex justify-between items-center">
        <Link to="/" className="text-2xl font-serif font-bold tracking-tighter text-brand-dark">
          MOVEXA<span className="text-brand-accent">.</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex space-x-9 items-center text-sm font-medium text-brand-dark/80">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `group relative transition-colors hover:text-brand-accent ${
                  isActive ? 'text-brand-accent' : ''
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {link.label}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-px bg-brand-accent transition-all duration-300 ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
          <Link
            to="/account"
            className="flex items-center gap-1.5 rounded-full border border-brand-dark/15 px-4 py-2 transition-all hover:border-brand-accent hover:text-brand-accent"
            title={user ? 'Your account' : 'Sign in'}
          >
            <Heart size={15} className="text-brand-accent" />
            {user ? 'Account' : 'Sign in'}
          </Link>
        </nav>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-brand-dark"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="md:hidden absolute top-full left-0 right-0 glass bg-white/95 flex flex-col p-6 space-y-1 shadow-2xl"
          >
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center justify-between text-lg py-3 border-b border-brand-dark/5 hover:text-brand-accent transition-colors ${
                    isActive ? 'text-brand-accent' : 'text-brand-dark'
                  }`
                }
              >
                {link.label}
                <ArrowRight size={16} />
              </NavLink>
            ))}
            <Link
              to="/account"
              className="flex items-center gap-2 text-lg py-3 text-brand-dark hover:text-brand-accent transition-colors"
            >
              <Heart size={17} className="text-brand-accent" />
              {user ? 'My Account' : 'Sign in / Favorites'}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
