'use client';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { CURRENCIES } from '@/lib/logic';
import { T } from '@/lib/i18n';
const CN = { SAR: 'ريال سعودي', SDG: 'جنيه سوداني', AED: 'درهم إماراتي', EGP: 'جنيه مصري', KWD: 'دينار كويتي', USD: 'US Dollar' };
export default function Profile() {
  const { t, lang, co, saveCompany } = useApp(), [f, setF] = useState(co), [msg, setMsg] = useState('');
  useEffect(() => setF(co), [co]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => { try { await saveCompany({ ...f, name: f.name.trim().slice(0, 150), fym: +f.fym }); setMsg(t('saved')); } catch { setMsg(t('cloudErr')); } setTimeout(() => setMsg(''), 2500); };
  const F = ({ k, label, type = 'text' }) => <label className="grid gap-1"><span>{label}</span><input type={type} maxLength={200} value={f[k] ?? ''} onChange={set(k)} /></label>;
  return (
    <div className="box p-5 max-w-2xl space-y-4">
      <div className="flex items-center justify-between"><div className="font-bold">{t('profT')}</div><span className="text-xs rounded-full px-2 py-1" style={{ background: 'var(--bg)' }}>{t('oneCo')}</span></div>
      <div className="grid sm:grid-cols-2 gap-3 text-xs text-mute">
        <F k="name" label={t('coName')} /><F k="tax" label={t('tax')} /><F k="cr" label={t('cr')} />
        <label className="grid gap-1"><span>{t('curr')}</span><select value={f.curr} onChange={set('curr')}>{CURRENCIES.map((c) => <option key={c} value={c}>{c} – {CN[c]}</option>)}</select></label>
        <label className="grid gap-1"><span>{t('fym')}</span><select value={f.fym} onChange={set('fym')}>{T[lang].months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</select></label>
        <F k="email" label={t('email')} type="email" /><div className="sm:col-span-2"><F k="addr" label={t('addr')} /></div>
      </div>
      <div className="flex items-center gap-3"><button className="btn pri" onClick={save}>{t('save')}</button><span className="text-sm text-emerald-600" role="status">{msg}</span></div>
    </div>
  );
}
