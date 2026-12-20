'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import Logo from './Logo';
const NAV = [['dashboard', 'nav_dash', 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'], ['upload', 'nav_up', 'M12 16V4m0 0-4 4m4-4 4 4M4 16v4h16v-4'], ['profile', 'nav_prof', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3']];
const Icon = ({ d }) => <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export default function Shell({ children }) {
  const { lang, t, CLOUD, ready, user, co, signOut } = useApp(), path = usePathname(), router = useRouter();
  const [mode, setMode] = useState('light'), [brand, setBrand] = useState('blue');
  useEffect(() => { setMode(localStorage.getItem('viso-mode') || 'light'); setBrand(localStorage.getItem('viso-brand') || 'blue'); }, []);
  useEffect(() => { document.documentElement.dataset.theme = mode; document.documentElement.dataset.brand = brand; try { localStorage.setItem('viso-mode', mode); localStorage.setItem('viso-brand', brand); } catch {} }, [mode, brand]);
  useEffect(() => { if (CLOUD && ready && !user) router.replace(`/${lang}/login`); }, [CLOUD, ready, user, lang, router]);
  if (!ready || (CLOUD && !user)) return <div className="min-h-dvh grid place-items-center text-mute">…</div>;
  const cur = NAV.find(([p]) => path.includes('/' + p)) || NAV[0], other = lang === 'ar' ? 'en' : 'ar', name = co.name || 'VISO';
  const pick = (b) => setBrand(brand === b ? 'blue' : b);
  const switcher = (cls) => (
            <div className={`items-center gap-1 px-1.5 py-1 rounded-2xl border border-line ${cls}`} style={{ background: 'var(--bg)' }}>
    <button className="th w-9 h-9 grid place-items-center rounded-xl" aria-pressed={brand === 'violet'} aria-label="Violet" onClick={() => pick('violet')}><span className="w-3.5 h-3.5 rounded-full" style={{ background: '#7C5CE0' }} /></button>
    <button className="th w-9 h-9 grid place-items-center rounded-xl" aria-pressed={brand === 'emerald'} aria-label="Teal" onClick={() => pick('emerald')}><span className="w-3.5 h-3.5 rounded-full" style={{ background: '#0D9488' }} /></button>
    <button className="th w-9 h-9 grid place-items-center rounded-xl" aria-pressed={mode === 'dark'} aria-label="Light / Dark" onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>{mode === 'dark' ? '☾' : '☀'}</button>
  </div>
  );
  return (
    <div className="min-h-dvh md:flex">
      <aside className="side hidden md:flex md:w-[72px] lg:w-72 shrink-0 flex-col p-3 lg:p-4 sticky top-0 h-dvh border-e border-line" style={{ background: 'var(--card)' }}>
        <div className="mb-6 flex justify-center lg:justify-start"><div className="lg:hidden"><Logo variant="mark" className="h-10" /></div><div className="hidden lg:block"><Logo tagline={t('tag')} /></div></div>
        <div className="hidden lg:flex items-center gap-3 p-3 mb-5 rounded-2xl border border-line" style={{ background: 'var(--bg)' }}><div className="w-10 h-10 rounded-xl bg-brand text-white grid place-items-center font-bold shrink-0">{name.trim().charAt(0).toUpperCase()}</div><div className="min-w-0"><div className="text-[11px] text-mute">{t('activeCo')}</div><div className="text-sm font-semibold truncate">{name}</div><div className="text-[11px] text-emerald-600 font-medium">{co.curr}</div></div></div>
        <nav className="space-y-1.5">{NAV.map(([p, k, d]) => <Link key={p} href={`/${lang}/${p}`} aria-current={cur[0] === p ? 'page' : undefined} title={t(k)} className={`min-h-[44px] flex items-center justify-center lg:justify-start gap-3 px-3 rounded-xl text-sm font-medium ${cur[0] === p ? 'navon' : 'navoff'}`}><Icon d={d} /><span className="hidden lg:inline">{t(k)}</span></Link>)}</nav>
      </aside>
      <div className="flex-1 min-w-0 pb-24 md:pb-0">
        <header className="sticky top-0 z-10 border-b border-line px-4 md:px-8 h-16 flex items-center justify-between" style={{ background: 'var(--card)' }}>
          <div className="min-w-0 flex items-center gap-3"><div className="md:hidden shrink-0"><Logo variant="mark" className="h-8" /></div><div className="min-w-0"><h1 className="font-bold text-base sm:text-lg truncate">{t(cur[1])}</h1><p className="text-[11px] sm:text-xs text-mute truncate leading-tight">{t('sub_' + { dashboard: 'dash', upload: 'up', profile: 'prof' }[cur[0]])}</p></div></div>
          <div className="flex items-center gap-2">
            {switcher('hidden sm:flex')}
            <span className="hidden md:inline-flex px-3 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-xs font-bold text-brand-700">{name} | {co.curr}</span>
            <Link className="btn sec" href={`/${other}/${cur[0]}`}>{t('lang')}</Link>
            {CLOUD && <button className="btn sec" onClick={async () => { await signOut(); router.replace(`/${lang}/login`); }}>{t('logout')}</button>}
          </div>
        </header>
        <main className="p-4 md:p-8 max-w-7xl mx-auto">
          {/* phones/tablets: the same company badge and theme controls the laptop header shows */}
          <div className="md:hidden flex items-center justify-between gap-2 mb-4 noprint">
            <span className="min-w-0 truncate px-3 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-xs font-bold text-brand-700">{name} | {co.curr}</span>
            {switcher('flex sm:hidden shrink-0')}
          </div>
          {children}
        </main>
      </div>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-3 border-t border-line" style={{ background: 'var(--card)' }}>{NAV.map(([p, k, d]) => <Link key={p} href={`/${lang}/${p}`} className={`min-h-[56px] py-2 flex flex-col items-center justify-center gap-0.5 text-xs ${cur[0] === p ? 'text-brand font-bold' : 'text-mute'}`}><Icon d={d} />{t(k)}</Link>)}</nav>
    </div>
  );
}
