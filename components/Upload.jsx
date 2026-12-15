'use client';
import { useMemo, useState } from 'react';
import { useApp } from './AppProvider';
import { readMatrix } from '@/lib/parse';
import { autoDetect, checkFile, FIELDS, guessMonth, indexMap, normalize, toCsv, toTable } from '@/lib/logic';
import { T } from '@/lib/i18n';
const REQ = ['account_code', 'account_name'];
export default function Upload() {
  const { t, lang, imp, importMonth } = useApp(), months = T[lang].months;
  const [mode, setMode] = useState('m'), [year, setYear] = useState(new Date().getFullYear()), [month, setMonth] = useState(1);
  const [files, setFiles] = useState([]), [names, setNames] = useState({}), [res, setRes] = useState([]), [errs, setErrs] = useState([]), [busy, setBusy] = useState(false);
  const first = files.find((f) => f.h);
  const missing = first ? [...REQ, ...(['debit', 'credit', 'balance'].some((k) => names[k]) ? [] : ['debit'])].filter((k) => !names[k]) : [];
  const preview = useMemo(() => { if (!first || missing.length) return null; const im = indexMap(first.h, names); return im.map ? normalize(first.d.slice(0, 5), im.map, { y: year, m: month }).out : null; }, [first, names, missing.length, year, month]);
  async function pick(list) {
    const arr = [...list].slice(0, mode === 'm' ? 1 : 12), out = [];
    for (const f of arr) {
      const o = { name: f.name, month: guessMonth(f.name) || month, replace: false }, bad = checkFile(f.name, f.size);
      if (bad) o.err = bad; else { try { const tb = toTable(await readMatrix(f)); if (tb.err) o.err = tb.err; else { o.h = tb.h; o.d = tb.d; } } catch { o.err = 'badFile'; } }
      out.push(o);
    }
    const fi = out.find((f) => f.h);
    setFiles(out); setRes([]); setErrs([]);
    setNames(fi ? Object.fromEntries(Object.entries(autoDetect(fi.h)).map(([k, i]) => [k, fi.h[i]])) : {});
  }
  async function loadSample() { const r = await fetch(`/samples/${T.en.months[month - 1]}_2026.xlsx`); if (r.ok) { setYear(2026); await pick([new File([await r.blob()], `${T.en.months[month - 1]}_2026.xlsx`)]); } }
  async function run() {
    setBusy(true); const R = [], E = [];
    for (const f of files) {
      if (f.err) { R.push({ k: 'bad', msg: `${f.name}: ${t(f.err)}` }); continue; }
      const m = mode === 'm' ? month : f.month, im = indexMap(f.h, names);
      if (imp[`${year}-${m}`] && !f.replace) { R.push({ k: 'skip', msg: t('skippedM')(f.name) }); continue; }
      if (im.missing) { R.push({ k: 'bad', msg: t('failM')(f.name, `${t('noCol')}: ${im.missing}`) }); continue; }
      const { out, errors } = normalize(f.d, im.map, { y: year, m });
      errors.forEach((e) => E.push({ file: f.name, n: e.n, why: t(e.why) }));
      try { await importMonth(year, m, f.name, out, errors.length); R.push({ k: 'ok', msg: t('okM')(f.name, out.length, errors.length) }); }
      catch { R.push({ k: 'bad', msg: t('failM')(f.name, t('cloudErr')) }); }
    }
    setRes(R); setErrs(E); setFiles([]); setBusy(false);
  }
  const dl = () => { const b = new Blob([toCsv(T[lang].rCol, errs.map((e) => [e.file, e.n, e.why]))], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'viso-errors.csv'; a.click(); URL.revokeObjectURL(a.href); };
  const cls = { ok: 'bg-emerald-50 text-emerald-700', skip: 'bg-amber-50 text-amber-700', bad: 'bg-rose-50 text-rose-700' };
  return (
    <section className="space-y-5">
      <div className="box p-4 space-y-4">
        <div><div className="font-bold">{t('upT')}</div><p className="text-sm text-mute">{t('upS')}</p></div>
        <div className="inline-flex rounded-xl p-1 text-sm" style={{ background: 'var(--bg)' }}>{[['m', 'modeM'], ['a', 'modeA']].map(([k, l]) => <button key={k} className={`btn ${mode === k ? 'bg-white text-navy shadow-sm' : 'text-mute'}`} onClick={() => { setMode(k); setFiles([]); }}>{t(l)}</button>)}</div>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-xs text-mute grid gap-1"><span>{t('year')}</span><input type="number" min="2000" max="2100" className="w-24" value={year} onChange={(e) => setYear(+e.target.value || year)} /></label>
          {mode === 'm' && <label className="text-xs text-mute grid gap-1"><span>{t('month')}</span><select value={month} onChange={(e) => setMonth(+e.target.value)}>{months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</select></label>}
          <a className="btn sec" href={`/samples/${T.en.months[month - 1]}_2026.xlsx`} download>{t('sample')}</a><button className="btn pri" onClick={loadSample}>{t('loadSample')}</button>
        </div>
        <label className="block border-2 border-dashed border-line rounded-xl p-8 text-center cursor-pointer"><div className="font-semibold">{t('drop')}</div><div className="text-xs text-mute mt-1">XLSX / CSV – 10MB</div><input type="file" multiple accept=".xlsx,.csv" className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ''; }} /></label>
        {files.map((f, i) => (
          <div key={i} className="rounded-lg border border-line p-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium break-all">{f.name}</span>{f.err ? <span className="text-rose-600">{t(f.err)}</span> : <span className="text-mute">{f.d.length} {t('rows')}</span>}
            {!f.err && mode === 'a' && <select className="ms-auto" value={f.month} onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, month: +e.target.value } : x)))}>{months.map((m, k) => <option key={k} value={k + 1}>{m}</option>)}</select>}
            {!f.err && imp[`${year}-${mode === 'm' ? month : f.month}`] && <label className="text-amber-600 flex items-center gap-1"><input type="checkbox" checked={f.replace} onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, replace: e.target.checked } : x)))} /> {t('replace')} ({t('exists')})</label>}
          </div>))}
        {first && <>
          <div><div className="font-semibold text-sm">{t('mapT')}</div><p className="text-xs text-mute mb-2">{t('autoOk')}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">{FIELDS.map((k) => <label key={k} className="text-xs text-mute grid gap-1"><span>{t(k)} {REQ.includes(k) && <b className="text-rose-600">*</b>}</span><select value={names[k] ?? ''} onChange={(e) => setNames({ ...names, [k]: e.target.value || undefined })}><option value="">{t('skip')}</option>{first.h.map((h, i) => <option key={i} value={h}>{h}</option>)}</select></label>)}</div>
            {missing.length > 0 && <p className="text-sm text-rose-600 mt-2">{t('missing')} {missing.map((k) => t(k)).join('، ')}</p>}</div>
          {preview && <div className="overflow-x-auto"><div className="text-xs text-mute my-2">{t('prevT')}</div><table className="w-full text-xs"><thead className="text-mute"><tr>{FIELDS.map((k) => <th key={k} className="px-2 py-1 text-start">{t(k)}</th>)}</tr></thead><tbody>{preview.map((r, i) => <tr key={i} className="border-t border-line">{FIELDS.map((k) => <td key={k} className="px-2 py-1">{r[k]}</td>)}</tr>)}</tbody></table></div>}
          {!missing.length && <button className="btn pri" disabled={busy} onClick={run}>{t('importNow')}</button>}
        </>}
        {res.map((r, i) => <div key={i} className={`text-sm rounded-lg px-3 py-2 ${cls[r.k]}`}>{r.msg}</div>)}
        {errs.length > 0 && <button className="btn sec" onClick={dl}>{t('errDl')}</button>}
      </div>
      <div className="box p-4"><div className="font-bold mb-3">{t('grid')} {year}</div><div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">{months.map((m, i) => { const e = imp[`${year}-${i + 1}`]; return <div key={i} className={`rounded-lg border p-2.5 ${e ? 'border-emerald-300' : 'border-line'}`} style={e ? { background: 'rgba(16,185,129,.08)' } : undefined}><div className="text-xs font-bold">{m}</div><div className={`text-[11px] mt-0.5 ${e ? 'text-emerald-600' : 'text-mute'}`}>{e ? `${t('done')} · ${e.ok}` : t('miss')}</div></div>; })}</div></div>
    </section>
  );
}
