import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  addDoc,
  orderBy,
  where,
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type { AppSettings, House, Inquiry, Visit } from './types';

export function useAuthUser(): { user: User | null; initializing: boolean } {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setInitializing(false);
    });
    return unsub;
  }, []);
  return { user, initializing };
}

/** Real-time snapshot of all houses. */
export function useHouses(): { houses: House[]; loading: boolean } {
  const [houses, setHouses] = useState<House[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const q = query(collection(db, 'houses'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: House[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as House), id: d.id }));
        setHouses(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);
  return { houses, loading };
}

/** Real-time read of settings/app. */
export function useSettings(): { settings: AppSettings | null; loading: boolean } {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'app'),
      (snap) => {
        setSettings(snap.exists() ? (snap.data() as AppSettings) : null);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);
  return { settings, loading };
}

/** Admin-only: all visits (for totals + per-house view counts). */
export function useVisits(): { visits: Visit[]; loading: boolean } {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const q = query(collection(db, 'visits'), orderBy('timestamp', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Visit[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as Visit), id: d.id }));
        setVisits(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);
  return { visits, loading };
}

/** Admin-only: all inquiries. */
export function useInquiries(): { inquiries: Inquiry[]; loading: boolean } {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Inquiry[] = [];
        snap.forEach((d) => list.push({ ...(d.data() as Inquiry), id: d.id }));
        setInquiries(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
  }, []);
  return { inquiries, loading };
}

/** Signed-in user's own inquiries (rules gate on email match). */
export function useMyInquiries(email: string | null): Inquiry[] {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  useEffect(() => {
    if (!email) {
      setInquiries([]);
      return;
    }
    const q = query(
      collection(db, 'inquiries'),
      where('email', '==', email),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: Inquiry[] = [];
      snap.forEach((d) => list.push({ ...(d.data() as Inquiry), id: d.id }));
      setInquiries(list);
    });
    return unsub;
  }, [email]);
  return inquiries;
}

/** Records a page view on a house detail page. */
export async function recordVisit(houseId: string, source: 'anonymous' | 'signed-in') {
  try {
    await addDoc(collection(db, 'visits'), {
      houseId,
      timestamp: new Date().toISOString(),
      source,
    });
  } catch {
    // Non-fatal: analytics must never break browsing.
  }
}
