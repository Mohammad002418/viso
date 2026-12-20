'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, CLOUD } from '@/lib/supabase';
import * as DB from '@/lib/db';
import { T } from '@/lib/i18n';
import { demoRows } from '@/lib/demo';
const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const EMPTY = { name: '', tax: '', cr: '', curr: 'SAR', fym: 1, email: '', addr: '' };
export default function AppProvider({ lang, children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(false), [cid, setCid] = useState(null);
  const [co, setCo] = useState(EMPTY), [rec, setRec] = useState([]), [imp, setImp] = useState({});
  const t = (k) => T[lang][k] ?? k;
  const apply = (d) => { setCid(d.companyId ?? null); setCo(d.co); setRec(d.rec); setImp(d.imp); };
  const reset = () => { setUser(null); setCid(null); setCo(EMPTY); setRec([]); setImp({}); };
  const load = useCallback(async (u) => { apply(await DB.loadAll(supabase, u.id)); setUser(u); }, []);
  useEffect(() => {
    if (!CLOUD) {
      try { const s = JSON.parse(localStorage.getItem('viso-demo') || 'null'); if (s) apply({ co: s.co, rec: s.rec, imp: s.imp }); } catch {}
      setReady(true); return;
    }
    supabase.auth.getSession().then(async ({ data }) => { if (data.session) await load(data.session.user).catch(() => {}); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') reset(); });
    return () => data.subscription.unsubscribe();
  }, [load]);
  useEffect(() => { if (!CLOUD && ready) try { localStorage.setItem('viso-demo', JSON.stringify({ co, rec, imp })); } catch {} }, [co, rec, imp, ready]);
  const value = {
    lang, t, CLOUD, user, ready, co, rec, imp,
    async signIn(email, password) { const r = await supabase.auth.signInWithPassword({ email, password }); if (r.error) throw r.error; await load(r.data.user); },
    async signUp(email, password, name) {
      const r = await supabase.auth.signUp({ email, password, options: { data: { name: String(name || '').slice(0, 100) }, emailRedirectTo: `${window.location.origin}/${lang}/login` } });
      if (r.error) throw r.error; if (!r.data.session) return 'confirm'; await load(r.data.user); return 'ok';
    },
    async signOut() { await supabase.auth.signOut(); reset(); },
    async saveCompany(c) { if (CLOUD) await DB.saveCompany(supabase, cid, c); setCo(c); },
    async importMonth(y, m, file, rows, bad) {
      if (CLOUD) await DB.saveImport(supabase, cid, y, m, file, rows, bad);
      setRec((r) => r.filter((x) => !(x.y === y && x.m === m)).concat(rows)); setImp((i) => ({ ...i, [`${y}-${m}`]: { file, ok: rows.length, bad } }));
    },
    loadDemo() { const r = demoRows(); setRec(r); const i = {}; r.forEach((x) => { i[`${x.y}-${x.m}`] = { file: 'demo', ok: 8, bad: 0 }; }); setImp(i); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
