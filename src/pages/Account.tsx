import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Inbox,
  LogOut,
  Loader2,
  Mail,
  Lock,
  UserPlus,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { auth, db } from '../firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { collection, addDoc } from 'firebase/firestore';
import HouseCard from '../components/HouseCard';
import { useAuthUser, useHouses, useMyInquiries } from '../lib/hooks';
import { getFavorites } from '../lib/favorites';
import { formatDate } from '../lib/format';
import type { House } from '../lib/types';

export default function Account() {
  const { user, initializing } = useAuthUser();
  const { houses, loading } = useHouses();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justCreated, setJustCreated] = useState(false);

  const myInquiries = useMyInquiries(user?.email ?? null);
  const favIds = getFavorites();
  const favHouses = houses.filter((h) => favIds.includes(h.id));

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        setJustCreated(true);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      const anyErr = err as { code?: string; message?: string };
      if (anyErr.code === 'auth/email-already-in-use') {
        setError('An account with that email already exists — try signing in.');
      } else if (anyErr.code === 'auth/invalid-credential' || anyErr.code === 'auth/user-not-found') {
        setError('Incorrect email or password.');
      } else {
        setError(anyErr.message ?? 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  // Quick "remind me" via a house-linked inquiry without full signup.
  const handleReminder = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'inquiries'), {
        name: user.displayName ?? user.email ?? 'Signed-in client',
        email: user.email,
        message: 'Saved this residence to favorites and requested a follow-up.',
        houseId: null,
        status: 'new',
        createdAt: new Date().toISOString(),
      });
      setJustCreated(true);
    } finally {
      setBusy(false);
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-brand-light pt-40 flex justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-light pt-28 pb-24">
      <div className="container mx-auto px-6 md:px-12">
        <p className="text-brand-accent text-sm font-semibold tracking-[0.25em] uppercase mb-3">Optional account</p>
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-brand-dark mb-4">
          {user ? 'Your account' : 'Favorites & inquiries'}
        </h1>
        <p className="text-brand-dark/60 font-light max-w-xl mb-12">
          Browsing and contacting never require an account. Sign in only if you would like to
          keep your inquiry history and contact reminders in one place.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Auth / profile */}
          <div>
            {user ? (
              <div className="glass p-8 rounded-2xl border border-black/5 shadow-xl">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3 bg-brand-accent/15 rounded-full">
                    <CheckCircle2 size={26} className="text-brand-accent" />
                  </div>
                  <div>
                    <p className="font-serif text-xl font-semibold text-brand-dark">
                      {user.displayName ?? 'Signed in'}
                    </p>
                    <p className="text-sm text-brand-dark/55">{user.email}</p>
                  </div>
                </div>
                <p className="text-sm text-brand-dark/60 font-light mb-6">
                  You can view your past inquiries below. Favorites are saved on this device.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleReminder}
                    disabled={busy}
                    className="inline-flex items-center gap-2 bg-brand-dark hover:bg-brand-accent text-white px-6 py-3 rounded-full text-sm font-medium transition-colors disabled:opacity-60"
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <Inbox size={16} />}
                    Contact me about favorites
                  </button>
                  <button
                    onClick={() => signOut(auth)}
                    className="inline-flex items-center gap-2 border border-brand-dark/15 text-brand-dark px-6 py-3 rounded-full text-sm font-medium hover:border-red-400 hover:text-red-500 transition-colors"
                  >
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass p-8 rounded-2xl border border-black/5 shadow-xl">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-serif text-xl font-semibold text-brand-dark">
                    {mode === 'signin' ? 'Sign in' : 'Create account'}
                  </h2>
                  <button
                    onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                    className="text-sm text-brand-accent font-medium hover:underline flex items-center gap-1"
                  >
                    {mode === 'signin' ? 'Create one' : 'Sign in instead'}
                    <ArrowRight size={14} />
                  </button>
                </div>

                <form onSubmit={handleAuth} className="space-y-4">
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-3.5 text-brand-dark/40" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 characters)"
                      className="w-full bg-white border border-black/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                  {error && <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200">{error}</div>}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 bg-brand-dark hover:bg-brand-accent text-white font-medium py-3.5 rounded-xl transition-colors disabled:opacity-60"
                  >
                    {busy ? <Loader2 size={17} className="animate-spin" /> : mode === 'signin' ? <Lock size={17} /> : <UserPlus size={17} />}
                    {mode === 'signin' ? 'Sign in' : 'Create account'}
                  </button>
                </form>

                <p className="text-xs text-brand-dark/45 mt-5 leading-relaxed">
                  Account creation is optional and only unlocks favorites follow-ups and your
                  inquiry history. Browsing and contacting remain open to everyone.
                </p>
              </div>
            )}
          </div>

          {/* Inquiry history */}
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-brand-dark mb-5">
              <Inbox size={20} className="text-brand-accent" /> Your inquiries
            </h2>
            {!user ? (
              <div className="bg-white border border-dashed border-brand-dark/15 rounded-2xl p-10 text-center text-brand-dark/50">
                <Inbox size={32} className="mx-auto mb-3 opacity-50" />
                <p className="font-light text-sm">
                  Sign in to see the status of the inquiries you have sent.
                </p>
              </div>
            ) : myInquiries.length === 0 ? (
              <div className="bg-white border border-dashed border-brand-dark/15 rounded-2xl p-10 text-center text-brand-dark/50">
                <p className="font-light text-sm">No inquiries yet from {user.email}.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {myInquiries.map((inq) => (
                  <div key={inq.id} className="bg-white rounded-2xl border border-black/5 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-[10px] uppercase tracking-widest font-semibold px-2.5 py-1 rounded-full ${
                          inq.status === 'new'
                            ? 'bg-brand-accent/15 text-brand-accent'
                            : inq.status === 'contacted'
                              ? 'bg-blue-50 text-blue-600'
                              : 'bg-brand-dark/5 text-brand-dark/50'
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="text-xs text-brand-dark/45">{formatDate(inq.createdAt)}</span>
                    </div>
                    <p className="text-sm text-brand-dark/75 font-light leading-relaxed">{inq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Favorites */}
        <div className="mb-8">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-brand-dark mb-2">
            <Heart size={22} className="text-brand-accent" /> Saved residences
          </h2>
          <p className="text-brand-dark/55 text-sm font-light mb-8">
            Stored on this device — no account required.
          </p>
        </div>

        {loading ? (
          <div className="h-64 bg-brand-dark/5 rounded-2xl animate-pulse" />
        ) : favHouses.length === 0 ? (
          <div className="bg-white border border-dashed border-brand-dark/15 rounded-2xl p-14 text-center">
            <Heart size={36} className="mx-auto mb-4 text-brand-dark/20" />
            <p className="text-brand-dark/55 font-light mb-6">
              Tap the heart on any residence to keep it here.
            </p>
            <Link
              to="/residences"
              className="inline-flex items-center gap-2 bg-brand-dark hover:bg-brand-accent text-white px-7 py-3 rounded-full text-sm font-medium transition-colors"
            >
              Browse residences <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {favHouses.map((house: House, i) => (
              <HouseCard key={house.id} house={house} index={i} />
            ))}
          </div>
        )}

        {justCreated && (
          <p className="text-sm text-brand-dark/55 mt-8">
            ✅ Reminder request sent — the commissioner will be in touch.
          </p>
        )}
      </div>
    </div>
  );
}
