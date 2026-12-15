import { T } from '@/lib/i18n';
export const fmt = (n, lang) => new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const COLS = ['account_code', 'account_name', 'debit', 'credit', 'balance', 'transaction_date', 'notes'];
/** كل القيم تُعرض كنص عادي عبر React (تهريب تلقائي) — لا يوجد dangerouslySetInnerHTML */
export default function Ledger({ rows, lang, sort, onSort }) {
  const t = (k) => T[lang][k];
  return (
    <table id="tbl" className="w-full text-sm">
      <thead className="text-mute text-xs" style={{ background: 'var(--bg)' }}><tr>{COLS.map((c) => <th key={c} className="px-3 py-2.5 text-start font-semibold" onClick={() => onSort?.(c)}>{t(c)}{sort?.[0] === c ? (sort[1] > 0 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead>
      <tbody>
        {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-mute">{t('none')}</td></tr>}
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-line">
            <td data-l={t('account_code')} className="px-3 py-2.5"><span className="cd px-2.5 py-1 rounded-lg font-mono text-xs font-bold">{r.account_code}</span></td>
            <td data-l={t('account_name')} className="px-3 py-2.5 font-medium">{r.account_name}</td>
            <td data-l={t('debit')} className="px-3 py-2.5 tabular-nums dr">{fmt(r.debit, lang)}</td>
            <td data-l={t('credit')} className="px-3 py-2.5 tabular-nums cr">{fmt(r.credit, lang)}</td>
            <td data-l={t('balance')} className="px-3 py-2.5 tabular-nums"><span className="px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ color: r.balance < 0 ? '#E11D48' : '#059669' }}>{fmt(r.balance, lang)}</span></td>
            <td data-l={t('transaction_date')} className="px-3 py-2.5 text-xs text-mute">{r.transaction_date}</td>
            <td data-l={t('notes')} className="px-3 py-2.5 text-xs text-mute">{r.notes}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
