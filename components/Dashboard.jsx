'use client';
import { useMemo, useState } from 'react';
import { useApp } from './AppProvider';
import Charts from './Charts';
import Ledger, { fmt } from './Ledger';
import { toCsv } from '@/lib/logic';
import { T } from '@/lib/i18n';
import Link from 'next/link';
const KP = [['kd', '#059669', 'linear-gradient(90deg,#10B981,#2DD4BF)', 'M7 17l9.2-9.2M17 17V7H7'], ['kc', '#E11D48', 'linear-gradient(90deg,#F43F5E,#EC4899)', 'M17 7l-9.2 9.2M7 7v10h10'], ['kb', 'var(--b6)', 'linear-gradient(90deg,var(--b6),#38BDF8)', 'M12 8v8M9 10c0-1 1.3-2 3-2s3 1 3 2-1.3 2-3 2-3 1-3 2 1.3 2 3 2 3-1 3-2'], ['kn', '#D97706', 'linear-gradient(90deg,#F59E0B,#FB923C)', 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2']];
export default function Dashboard() {
  const { lang, t, co, rec, loadDemo, CLOUD } = useApp(), months = T[lang].months;
  const years = useMemo(() => [...new Set(rec.map((r) => r.y))].sort(), [rec]);
  const [yr, setYr] = useState(0), [from, setFrom] = useState(1), [to, setTo] = useState(12), [q, setQ] = useState(''), [sort, setSort] = useState(['m', 1]), [page, setPage] = useState(1);
  const year = years.includes(yr) ? yr : years[years.length - 1] || new Date().getFullYear();
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase(), [k, d] = sort;
    return rec.filter((r) => r.y === year && r.m >= from && r.m <= to && (!s || `${r.account_code} ${r.account_name} ${r.notes}`.toLowerCase().includes(s)))
      .sort((a, b) => (typeof a[k] === 'number' ? a[k] - b[k] : String(a[k]).localeCompare(String(b[k]))) * d);
  }, [rec, year, from, to, q, sort]);
  const D = rows.reduce((s, r) => s + r.debit, 0), C = rows.reduce((s, r) => s + r.credit, 0), vals = [fmt(D, lang), fmt(C, lang), fmt(D - C, lang), rows.length];
  const pages = Math.max(1, Math.ceil(rows.length / 10)), pg = Math.min(page, pages);
  const exportCsv = () => {
    const cols = ['account_code', 'account_name', 'debit', 'credit', 'balance', 'transaction_date', 'notes'];
    const blob = new Blob([toCsv(cols.map((c) => t(c)), rows.map((r) => cols.map((c) => r[c])))], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'viso-report.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  const Sel = ({ label, value, set, opts }) => <label className="text-xs text-mute grid gap-1"><span>{label}</span><select value={value} onChange={(e) => { set(+e.target.value); setPage(1); }}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  return (
    <section className="space-y-5">
      <div className="text-sm text-mute">{[year, co.name || 'VISO', months[from - 1] + (from !== to ? ' – ' + months[to - 1] : '')].join('  |  ')}</div>
      <div className="box p-3 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 items-end noprint">
        <Sel label={t('year')} value={year} set={setYr} opts={(years.length ? years : [year]).map((y) => [y, y])} />
        <Sel label={t('from')} value={from} set={setFrom} opts={months.map((m, i) => [i + 1, m])} />
        <Sel label={t('to')} value={to} set={setTo} opts={months.map((m, i) => [i + 1, m])} />
        <label className="text-xs text-mute grid gap-1 col-span-2 sm:col-span-1 sm:flex-1 sm:min-w-[160px]"><span>{t('search')}</span><input value={q} maxLength={100} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></label>
        <button className="btn sec" onClick={exportCsv}>{t('export')}</button><button className="btn sec" onClick={() => window.print()}>{t('print')}</button>
      </div>
      {rec.length === 0 && (
        <div className="box p-8 text-center" style={{ background: 'var(--b0)', borderColor: 'var(--b1)' }}>
          <div className="font-bold text-lg mb-1">{t('emptyH')}</div><p className="text-mute text-sm mb-4">{t('emptyP')}</p>
          <div className="flex gap-2 justify-center flex-wrap"><Link href={`/${lang}/upload`} className="btn pri">{t('goUp')}</Link>{!CLOUD && <button className="btn sec" onClick={loadDemo}>{t('demo')}</button>}</div>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{KP.map(([k, c, bar, ic], i) => (
        <div key={k} className="box kpi p-5" style={{ '--bar': bar }}>
          <div className="flex items-center justify-between"><span className="text-sm font-semibold text-mute">{t(k)}</span><span className="w-9 h-9 rounded-xl grid place-items-center" style={{ color: c, background: `color-mix(in srgb,${c} 12%,var(--card))` }}><svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ic} /></svg></span></div>
          <div className="mt-3 text-xl xl:text-2xl font-bold tabular-nums break-words" style={{ direction: 'ltr', textAlign: 'start', color: i === 2 && D - C < 0 ? '#E11D48' : undefined }}>{vals[i]}{i < 3 && <span className="text-xs font-medium text-mute"> {co.curr}</span>}</div>
        </div>))}</div>
      <Charts rec={rec} rows={rows} year={year} years={years} t={t} months={months} />
      <div className="box overflow-hidden">
        <div className="overflow-x-auto"><Ledger rows={rows.slice((pg - 1) * 10, pg * 10)} lang={lang} sort={sort} onSort={(c) => setSort([c, sort[0] === c ? -sort[1] : 1])} /></div>
        <div className="flex items-center justify-between p-3 text-sm text-mute"><span>{t('pageOf')(pg, pages, rows.length)}</span><div className="flex gap-2"><button className="btn sec" onClick={() => setPage(Math.max(1, pg - 1))}>{t('prev')}</button><button className="btn sec" onClick={() => setPage(Math.min(pages, pg + 1))}>{t('next')}</button></div></div>
      </div>
    </section>
  );
}
