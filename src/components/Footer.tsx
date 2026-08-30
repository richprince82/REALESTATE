import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';
import { useSettings } from '../lib/hooks';

export default function Footer() {
  const { settings } = useSettings();
  const contact = settings?.commissionerContactInfo;

  return (
    <footer className="bg-brand-dark text-white py-14 md:py-20">
      <div className="container mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-5 space-y-6">
          <h2 className="text-3xl font-serif font-bold">
            MOVEXA<span className="text-brand-accent">.</span>
          </h2>
          <p className="text-white/60 max-w-sm leading-relaxed font-light">
            Curating the finest premium real-estate experiences. Elevate your living standards
            with our exclusive portfolio of distinct properties.
          </p>
          <div className="flex items-center gap-2 text-sm text-white/50">
            <MapPin size={15} className="text-brand-accent" />
            Serving discerning buyers worldwide
          </div>
        </div>

        <div className="md:col-span-3">
          <h4 className="text-lg font-serif font-medium mb-6 text-brand-accent">Explore</h4>
          <ul className="space-y-3 text-sm text-white/60">
            <li><Link to="/residences" className="hover:text-white transition-colors">Residences</Link></li>
            <li><Link to="/neighborhoods" className="hover:text-white transition-colors">Neighborhoods</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h4 className="text-lg font-serif font-medium mb-6 text-brand-accent">Commissioner</h4>
          <ul className="space-y-3 text-sm text-white/60">
            <li className="font-medium text-white/80">{contact?.name ?? 'Richard Prince'}</li>
            {contact?.phone && (
              <li className="flex items-center gap-2">
                <Phone size={14} className="text-brand-accent" />
                <a href={`tel:${contact.phone}`} className="hover:text-white transition-colors">{contact.phone}</a>
              </li>
            )}
            {contact?.email && (
              <li className="flex items-center gap-2">
                <Mail size={14} className="text-brand-accent" />
                <a href={`mailto:${contact.email}`} className="hover:text-white transition-colors">{contact.email}</a>
              </li>
            )}
            <li className="pt-2 text-white/40">
              Private viewings by appointment.
            </li>
          </ul>
        </div>
      </div>

      <div className="container mx-auto px-6 md:px-12 mt-14 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center text-xs text-white/40">
        <p>&copy; {new Date().getFullYear()} Movexa Real Estate. All rights reserved.</p>
        <p className="mt-3 md:mt-0">Designed for Excellence.</p>
      </div>
    </footer>
  );
}
