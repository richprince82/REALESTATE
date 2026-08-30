import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import {
  LayoutDashboard,
  LogOut,
  Home,
  Inbox,
  Settings,
  Users,
  Database,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  X,
  ShieldCheck,
  Eye,
  Check,
} from 'lucide-react';
import { auth, db, storage, functions } from '../firebase';
import { formatDate, formatPrice, neighborhoodFromAddress } from '../lib/format';
import type { House, Inquiry } from '../lib/types';

type Tab = 'overview' | 'listings' | 'inquiries' | 'settings';

const EMPTY_FORM: Omit<House, 'id'> = {
  title: '',
  description: '',
  price: 0,
  address: '',
  geo: { lat: 0, lng: 0 },
  bedrooms: 0,
  bathrooms: 0,
  sizeSqm: 0,
  amenities: [],
  images: [],
  videos: [],
  status: 'available',
  commissionerContact: { name: 'Richard Prince', phone: '+1 (310) 555-0148', email: 'richprince84@gmail.com' },
};

export default function Admin() {
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<Tab>('overview');
  const [msg, setMsg] = useState('');

  const [houses, setHouses] = useState<House[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);

  // Listing form state
  const [editing, setEditing] = useState<House | 'new' | null>(null);
  const [form, setForm] = useState<any>({ ...EMPTY_FORM, amenities: [] as string[], images: [] as string[] });
  const [formBusy, setFormBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Transfer admin state
  const [transferEmail, setTransferEmail] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);

  const [confirmKill, setConfirmKill] = useState(false);
  const [killBusy, setKillBusy] = useState(false);

  // ------------------------------------------------------------------ AUTH
  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (cancelled) return;
      setUser(u);
      if (!u) {
        setIsAdmin(false);
        setChecking(false);
        return;
      }
      // Re-enter the checking state while claims are verified so the
      // redirect guard never fires mid-verification (onAuthStateChanged
      // can fire a preliminary null before the signed-in user arrives).
      setChecking(true);
      let attempts = 0;
      let granted = false;
      while (attempts < 8 && !granted) {
        try {
          const token = await u.getIdTokenResult(true);
          granted = !!token.claims.admin;
          attempts += 1;
          if (!granted && attempts < 8) await new Promise((r) => setTimeout(r, 2000));
        } catch {
          attempts = 8;
        }
      }
      if (!cancelled) {
        setIsAdmin(granted);
        setChecking(false);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  // Gate: signed-in but not admin → away.
  useEffect(() => {
    if (!checking && user && !isAdmin) {
      navigate('/', { replace: true });
    }
  }, [checking, user, isAdmin, navigate]);

  // -------------------------------------------------------------- DATA
  useEffect(() => {
    if (!isAdmin) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(query(collection(db, 'houses'), orderBy('createdAt', 'desc')), (snap) => {
        const list: House[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as House), id: d.id }));
        setHouses(list);
      }),
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'visits'), orderBy('timestamp', 'desc')), (snap) => {
        const list: any[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setVisits(list);
      }),
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'inquiries'), orderBy('createdAt', 'desc')), (snap) => {
        const list: Inquiry[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as Inquiry), id: d.id }));
        setInquiries(list);
      }),
    );
    unsubs.push(
      onSnapshot(doc(db, 'settings', 'app'), (snap) => {
        setSettingsData(snap.exists() ? snap.data() : null);
      }),
    );

    return () => unsubs.forEach((u) => u());
  }, [isAdmin]);

  // Per-house view counts
  const viewsByHouse = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of visits) map.set(v.houseId, (map.get(v.houseId) ?? 0) + 1);
    return map;
  }, [visits]);

  const totalVisits = visits.length;
  const availableCount = houses.filter((h) => h.status === 'available').length;
  const bookedCount = houses.filter((h) => h.status === 'booked').length;
  const newInquiries = inquiries.filter((i) => i.status === 'new').length;

  const flash = (m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg(''), 6000);
  };

  // ----------------------------------------------------------------- LOGIN
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        try {
          await createUserWithEmailAndPassword(auth, email, password);
          flash('Account created. If this email is the configured admin, the dashboard will open shortly.');
        } catch (createErr: any) {
          setLoginError(createErr.message);
        }
      } else {
        setLoginError(err.message);
      }
    } finally {
      setLoginBusy(false);
    }
  };

  // ------------------------------------------------------------ LISTING CRUD
  const openNew = () => {
    setEditing('new');
    setForm({ ...EMPTY_FORM, amenities: [] as string[], images: [] as string[] });
  };

  const openEdit = (h: House) => {
    setEditing(h);
    setForm({
      ...h,
      amenities: [...(h.amenities ?? [])],
      images: [...(h.images ?? [])],
      videos: [...(h.videos ?? [])],
      geo: { ...(h.geo ?? { lat: 0, lng: 0 }) },
      commissionerContact: { ...(h.commissionerContact ?? EMPTY_FORM.commissionerContact) },
    });
  };

  const handleUpload = async (file: File) => {
    if (!file || !user) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `house-images/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
      const snap = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snap.ref);
      setForm((f: any) => ({ ...f, images: [...(f.images ?? []), url] }));
      flash('Photo uploaded.');
    } catch (e) {
      console.error(e);
      flash('Upload failed — check Storage permissions.');
    } finally {
      setUploading(false);
    }
  };

  const saveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormBusy(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        bedrooms: Number(form.bedrooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        sizeSqm: Number(form.sizeSqm) || 0,
        amenities: form.amenities.map((a: string) => a.trim()).filter(Boolean),
        images: (form.images ?? []).filter(Boolean),
        videos: (form.videos ?? []).filter(Boolean),
        geo: { lat: Number(form.geo?.lat) || 0, lng: Number(form.geo?.lng) || 0 },
      };
      if (editing === 'new') {
        await addDoc(collection(db, 'houses'), { ...payload, createdAt: new Date().toISOString() });
        flash('Residence added to the portfolio.');
      } else if (editing) {
        await updateDoc(doc(db, 'houses', editing.id), payload);
        flash('Residence updated.');
      }
      setEditing(null);
    } catch (err) {
      console.error(err);
      flash('Could not save the residence.');
    } finally {
      setFormBusy(false);
    }
  };

  const removeListing = async (h: House) => {
    if (!window.confirm(`Delete "${h.title}" from the portfolio? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, 'houses', h.id));
      flash('Residence deleted.');
    } catch (err) {
      console.error(err);
      flash('Could not delete the residence.');
    }
  };

  // -------------------------------------------------------------- INQUIRIES
  const setInquiryStatus = async (inq: Inquiry, status: Inquiry['status']) => {
    try {
      await updateDoc(doc(db, 'inquiries', inq.id), { status });
    } catch (err) {
      console.error(err);
      flash('Could not update inquiry.');
    }
  };

  // ----------------------------------------------------------- ADMIN TOOLS
  const runCallable = async (name: string) => {
    try {
      const fn = httpsCallable(functions, name);
      const res = (await fn()) as { data: { message?: string } };
      flash(res.data.message ?? `${name} executed.`);
    } catch (err: any) {
      flash(`Error: ${err.message ?? err}`);
    }
  };

  const doTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Transfer admin rights to ${transferEmail}? You will lose access immediately.`)) return;
    setTransferBusy(true);
    try {
      const fn = httpsCallable(functions, 'transferAdmin');
      const res = (await fn({ newAdminEmail: transferEmail })) as { data: { message: string } };
      flash(res.data.message);
      setTransferEmail('');
    } catch (err: any) {
      flash(`Transfer failed: ${err.message ?? err}`);
    } finally {
      setTransferBusy(false);
    }
  };

  const doKill = async () => {
    setKillBusy(true);
    try {
      const fn = httpsCallable(functions, 'killDemoData');
      const res = (await fn()) as { data: { message: string } };
      flash(res.data.message);
      setConfirmKill(false);
    } catch (err: any) {
      flash(`Error: ${err.message ?? err}`);
    } finally {
      setKillBusy(false);
    }
  };

  // ---------------------------------------------------------------- RENDER
  if (checking) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-accent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center py-24 px-6">
        <div className="glass-dark max-w-md w-full p-8 rounded-2xl border border-white/10 shadow-2xl">
          <h2 className="text-3xl font-serif text-white font-bold mb-2">Admin Portal</h2>
          <p className="text-white/50 text-sm mb-2">
            Sign in with the configured commissioner account to continue.
          </p>
          <p className="text-white/30 text-xs mb-8 flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-brand-accent" /> Access is granted server-side via secure custom claims.
          </p>

          {loginError && (
            <div className="bg-red-500/10 border border-red-500/40 text-red-400 p-3 rounded-lg mb-6 text-sm">
              {loginError}
            </div>
          )}
          {msg && (
            <div className="bg-brand-accent/15 border border-brand-accent/40 text-brand-accent p-3 rounded-lg mb-6 text-sm">
              {msg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-white/60 text-xs uppercase tracking-widest mb-1.5 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent transition-colors"
                required
              />
            </div>
            <div>
              <label className="text-white/60 text-xs uppercase tracking-widest mb-1.5 block">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-brand-accent transition-colors"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full bg-brand-accent hover:bg-brand-accent/90 text-white font-medium py-3 rounded-lg transition-colors mt-6 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {loginBusy && <Loader2 size={16} className="animate-spin" />}
              Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Not admin (redirect also fires) — show a brief notice.
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white font-serif text-xl">
        Redirecting…
      </div>
    );
  }

  const NAV: { key: Tab; label: string; icon: any; count?: number }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'listings', label: 'Listings', icon: Home, count: houses.length },
    { key: 'inquiries', label: 'Inquiries', icon: Inbox, count: newInquiries },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col md:flex-row pt-16 md:pt-0">
      {/* Sidebar */}
      <aside className="md:w-64 md:min-h-screen bg-[#101014] border-r border-white/10 p-6 md:sticky md:top-0 md:h-screen flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-serif font-bold">
            MOVEXA<span className="text-brand-accent">.</span>
          </h2>
          <span className="md:hidden text-white/40 text-xs">Admin</span>
        </div>

        <nav className="flex-1 space-y-1.5 flex md:block gap-2 overflow-x-auto">
          {NAV.map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors whitespace-nowrap ${
                tab === key ? 'bg-white/10 text-white' : 'text-white/45 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={18} className={tab === key ? 'text-brand-accent' : ''} />
                {label}
              </span>
              {typeof count === 'number' && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${count > 0 ? 'bg-brand-accent/20 text-brand-accent' : 'bg-white/5 text-white/40'}`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-6 pt-4 border-t border-white/10">
          <p className="text-xs text-white/40 mb-1 truncate">{user.email}</p>
          <button
            onClick={() => { void signOut(auth); }}
            className="flex items-center gap-3 text-white/45 hover:text-red-400 px-3 py-2 rounded-lg transition-colors w-full"
          >
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 md:p-12 overflow-y-auto">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold mb-1">
              {tab === 'overview' && 'Overview'}
              {tab === 'listings' && 'Portfolio'}
              {tab === 'inquiries' && 'Inquiries'}
              {tab === 'settings' && 'System Settings'}
            </h1>
            <p className="text-white/40 text-sm">
              {settingsData?.demoModeEnabled
                ? 'Demo mode is ON — demo listings are live.'
                : 'Demo mode is OFF.'}
              {settingsData?.adminEmail && ` · Admin: ${settingsData.adminEmail}`}
            </p>
          </div>
        </div>

        {msg && (
          <div className="mb-8 p-4 bg-brand-accent/15 border border-brand-accent/40 rounded-xl text-brand-accent font-medium text-sm">
            {msg}
          </div>
        )}

        {/* ---------------------------------------------------- OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total visits', value: totalVisits, icon: Eye },
                { label: 'Available', value: availableCount, icon: Home },
                { label: 'Booked', value: bookedCount, icon: Home },
                { label: 'New inquiries', value: newInquiries, icon: Inbox },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="bg-[#141419] border border-white/10 rounded-2xl p-5">
                  <Icon size={18} className="text-brand-accent mb-3" />
                  <p className="text-4xl font-serif font-semibold">{value}</p>
                  <p className="text-white/40 text-sm mt-1">{label}</p>
                </div>
              ))}
            </div>

            <div>
              <h2 className="text-xl font-serif font-semibold mb-4 flex items-center gap-2">
                <Eye size={18} className="text-brand-accent" /> Views per residence
              </h2>
              <div className="bg-[#141419] border border-white/10 rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-white/40 border-b border-white/10">
                      <th className="p-4 font-medium">Residence</th>
                      <th className="p-4 font-medium">Area</th>
                      <th className="p-4 font-medium text-right">Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {houses.length === 0 && (
                      <tr><td colSpan={3} className="p-6 text-white/35 text-center">No residences yet.</td></tr>
                    )}
                    {houses.map((h) => (
                      <tr key={h.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                        <td className="p-4 text-white/85">{h.title}</td>
                        <td className="p-4 text-white/40">{neighborhoodFromAddress(h.address)}</td>
                        <td className="p-4 text-right font-semibold text-brand-accent">{viewsByHouse.get(h.id) ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- LISTINGS */}
        {tab === 'listings' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-white/40 text-sm">{houses.length} residence{houses.length === 1 ? '' : 's'} in the portfolio</p>
              <button
                onClick={openNew}
                className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/85 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-colors"
              >
                <Plus size={16} /> Add residence
              </button>
            </div>

            {editing ? (
              <form onSubmit={saveListing} className="bg-[#141419] border border-white/10 rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-serif font-semibold">{editing === 'new' ? 'New residence' : `Edit — ${editing.title}`}</h3>
                  <button type="button" onClick={() => setEditing(null)} className="text-white/40 hover:text-white"><X size={20} /></button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Title">
                    <AdminInput value={form.title} onChange={(v) => setForm({ ...form, title: v })} required />
                  </Field>
                  <Field label="Address">
                    <AdminInput value={form.address} onChange={(v) => setForm({ ...form, address: v })} placeholder="Beverly Hills, CA" />
                  </Field>
                  <Field label="Price (USD)">
                    <AdminInput type="number" value={form.price} onChange={(v) => setForm({ ...form, price: Number(v) })} />
                  </Field>
                  <Field label="Status">
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                    >
                      <option value="available">Available</option>
                      <option value="booked">Booked</option>
                    </select>
                  </Field>
                  <Field label="Bedrooms"><AdminInput type="number" value={form.bedrooms} onChange={(v) => setForm({ ...form, bedrooms: Number(v) })} /></Field>
                  <Field label="Bathrooms"><AdminInput type="number" value={form.bathrooms} onChange={(v) => setForm({ ...form, bathrooms: Number(v) })} /></Field>
                  <Field label="Size (m²)"><AdminInput type="number" value={form.sizeSqm} onChange={(v) => setForm({ ...form, sizeSqm: Number(v) })} /></Field>
                  <Field label="Latitude"><AdminInput type="number" step="any" value={form.geo?.lat} onChange={(v) => setForm({ ...form, geo: { ...form.geo, lat: Number(v) } })} /></Field>
                  <Field label="Longitude"><AdminInput type="number" step="any" value={form.geo?.lng} onChange={(v) => setForm({ ...form, geo: { ...form.geo, lng: Number(v) } })} /></Field>
                </div>

                <Field label="Description">
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-brand-accent resize-none"
                  />
                </Field>

                <Field label="Amenities (comma separated)">
                  <AdminInput value={(form.amenities ?? []).join(', ')} onChange={(v) => setForm({ ...form, amenities: v.split(',').map((x: string) => x.trim()) })} placeholder="Pool, Wine Cellar, Smart Home" />
                </Field>

                <Field label="Video URLs (comma separated)">
                  <AdminInput value={(form.videos ?? []).join(', ')} onChange={(v) => setForm({ ...form, videos: v.split(',').map((x: string) => x.trim()) })} placeholder="https://…, https://…" />
                </Field>

                {/* Images */}
                <div>
                  <label className="text-xs text-white/50 uppercase tracking-widest mb-2 block">Photos</label>
                  <div className="flex flex-wrap gap-3 mb-3">
                    {(form.images ?? []).map((url: string, i: number) => (
                      <div key={i} className="relative w-28 h-20 rounded-lg overflow-hidden group">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, images: (form.images ?? []).filter((_: string, j: number) => j !== i) })}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-400 transition-opacity"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-2 bg-white/5 border border-white/15 rounded-lg px-4 py-2.5 text-sm cursor-pointer hover:bg-white/10 transition-colors">
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    {uploading ? 'Uploading…' : 'Upload photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleUpload(f); e.target.value = ''; }} />
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={formBusy || uploading}
                    className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/85 text-white px-6 py-3 rounded-full text-sm font-medium transition-colors disabled:opacity-60"
                  >
                    {formBusy && <Loader2 size={15} className="animate-spin" />}
                    Save residence
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="px-6 py-3 rounded-full text-sm text-white/50 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {houses.map((h) => (
                  <div key={h.id} className="bg-[#141419] border border-white/10 rounded-2xl overflow-hidden flex">
                    <img
                      src={h.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=800'}
                      alt=""
                      className="w-32 h-full object-cover"
                    />
                    <div className="flex-1 p-4 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-serif font-semibold truncate">{h.title}</h3>
                          <p className="text-white/40 text-xs mt-0.5">{h.address}</p>
                        </div>
                        <span className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded-full shrink-0 ${h.status === 'available' ? 'bg-brand-accent/20 text-brand-accent' : 'bg-white/10 text-white/60'}`}>
                          {h.status}
                        </span>
                      </div>
                      <p className="text-sm text-white/60 mt-2">{formatPrice(h.price)} · {h.bedrooms} bd / {h.bathrooms} ba{h.isDemo ? ' · demo' : ''}</p>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => openEdit(h)}
                          className="inline-flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          onClick={() => void removeListing(h)}
                          className="inline-flex items-center gap-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {houses.length === 0 && (
                  <div className="md:col-span-2 bg-[#141419] border border-dashed border-white/15 rounded-2xl p-12 text-center text-white/40">
                    The portfolio is empty. Use “Add residence” or seed demo data from Settings.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* --------------------------------------------------- INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 && (
              <div className="bg-[#141419] border border-dashed border-white/15 rounded-2xl p-12 text-center text-white/40">
                No inquiries yet. Submissions from the Contact page and Book-a-Visit forms appear here.
              </div>
            )}
            {inquiries.map((inq) => {
              const house = houses.find((h) => h.id === inq.houseId);
              return (
                <div key={inq.id} className="bg-[#141419] border border-white/10 rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 bg-brand-accent/15 rounded-full">
                        <Users size={18} className="text-brand-accent" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{inq.name} <span className="text-white/35 font-light">· {inq.email}</span></p>
                        <p className="text-white/40 text-xs">{formatDate(inq.createdAt)}{inq.isDemo ? ' · demo' : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full ${inq.status === 'new' ? 'bg-brand-accent/20 text-brand-accent' : inq.status === 'contacted' ? 'bg-blue-500/15 text-blue-300' : 'bg-white/5 text-white/40'}`}>
                        {inq.status}
                      </span>
                      {inq.status !== 'contacted' && (
                        <button
                          onClick={() => void setInquiryStatus(inq, 'contacted')}
                          className="text-xs bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Mark contacted
                        </button>
                      )}
                      {inq.status !== 'closed' && (
                        <button
                          onClick={() => void setInquiryStatus(inq, 'closed')}
                          className="text-xs bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Close
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-white/70 text-sm font-light leading-relaxed">{inq.message}</p>
                  {house && (
                    <p className="text-xs text-brand-accent mt-3">
                      Regarding: {house.title} · {house.address}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ---------------------------------------------------- SETTINGS */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
            {/* Transfer admin */}
            <div className="bg-[#141419] border border-white/10 rounded-2xl p-6">
              <div className="p-3 bg-brand-accent/15 rounded-xl w-max mb-4">
                <ShieldCheck size={22} className="text-brand-accent" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Transfer Admin</h3>
              <p className="text-white/40 text-sm mb-6 leading-relaxed">
                Hands the sole admin claim to another registered account. Your claim is revoked
                immediately. This is one-way until the new admin transfers it back.
              </p>
              <form onSubmit={doTransfer} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={transferEmail}
                  onChange={(e) => setTransferEmail(e.target.value)}
                  placeholder="new.admin@example.com"
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
                />
                <button
                  type="submit"
                  disabled={transferBusy}
                  className="bg-white text-black px-5 py-3 rounded-lg text-sm font-medium hover:bg-white/85 transition-colors disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {transferBusy && <Loader2 size={14} className="animate-spin" />}
                  Transfer
                </button>
              </form>
            </div>

            {/* Seed demo */}
            <div className="bg-[#141419] border border-white/10 rounded-2xl p-6">
              <div className="p-3 bg-brand-accent/15 rounded-xl w-max mb-4">
                <Database size={22} className="text-brand-accent" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Demo data</h3>
              <p className="text-white/40 text-sm mb-6 leading-relaxed">
                Seeds 8 sample residences, visits and inquiries (all flagged <code className="text-white/60">isDemo</code>),
                and turns demo mode on. Safe to re-run.
              </p>
              <button
                onClick={() => void runCallable('seedDemoData')}
                className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-medium hover:bg-white/85 transition-colors"
              >
                Seed demo data
              </button>
            </div>

            {/* Kill demo */}
            <div className="bg-[#141419] border border-red-500/25 rounded-2xl p-6">
              <div className="p-3 bg-red-500/15 rounded-xl w-max mb-4">
                <Trash2 size={22} className="text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-red-100 mb-2">Kill Demo Data</h3>
              <p className="text-red-100/50 text-sm mb-6 leading-relaxed">
                Permanently deletes everything flagged <code className="text-red-200/60">isDemo</code> across all
                collections and switches demo mode off. This action cannot be undone.
              </p>
              {!confirmKill ? (
                <button
                  onClick={() => setConfirmKill(true)}
                  className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors"
                >
                  Kill demo data…
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-red-200 text-sm">
                    Are you absolutely sure? This deletes all demo content permanently.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => void doKill()}
                      disabled={killBusy}
                      className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors disabled:opacity-60"
                    >
                      {killBusy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      Yes, delete everything
                    </button>
                    <button
                      onClick={() => setConfirmKill(false)}
                      className="text-white/50 hover:text-white px-6 py-2.5 rounded-full text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Small local helpers for the admin form
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-white/50 uppercase tracking-widest mb-2 block">{label}</label>
      {children}
    </div>
  );
}

function AdminInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  step,
  required,
}: {
  value: any;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <input
      type={type}
      step={step}
      required={required}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-brand-accent"
    />
  );
}
