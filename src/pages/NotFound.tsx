import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-brand-light pt-40 pb-24 flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-[7rem] leading-none text-brand-dark/10 font-bold select-none">404</p>
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-brand-dark mb-3 -mt-6">This address does not exist</h1>
      <p className="text-brand-dark/55 font-light max-w-md mb-10">
        The page you are looking for may have been moved or is no longer part of the portfolio.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 bg-brand-dark hover:bg-brand-accent text-white px-8 py-4 rounded-full font-medium transition-colors"
      >
        <ArrowLeft size={18} /> Back to MOVEXA
      </Link>
    </div>
  );
}
