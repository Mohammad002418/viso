const chk = async (q) => { const r = await q; if (r.error) throw r.error; return r.data; };
const toCo = (c) => ({ name: c.name || '', tax: c.tax_number || '', cr: c.commercial_register || '', curr: c.currency || 'SAR', fym: c.financial_year_start_month || 1, email: c.email || '', addr: c.address || '' });
export async function loadAll(sb, uid) {
  let co = await chk(sb.from('companies').select('*').eq('user_id', uid).maybeSingle());
  if (!co) co = await chk(sb.from('companies').insert({ user_id: uid, name: '' }).select().single());
  const imps = await chk(sb.from('excel_imports').select('*').eq('company_id', co.id)), rec = [];
  for (let i = 0; ; i += 1000) {
    const p = await chk(sb.from('financial_records').select('*').eq('company_id', co.id).order('id').range(i, i + 999));
    rec.push(...p.map((r) => ({ y: r.period_year, m: r.period_month, account_code: r.account_code, account_name: r.account_name, debit: +r.debit, credit: +r.credit, balance: +r.balance, transaction_date: r.transaction_date || '', notes: r.notes || '' })));
    if (p.length < 1000) break;
  }
  const imp = {}; imps.forEach((i) => { imp[`${i.period_year}-${i.period_month}`] = { file: i.file_name, ok: i.imported_records, bad: i.failed_records }; });
  return { companyId: co.id, co: toCo(co), rec, imp };
}
export const saveCompany = (sb, id, c) => chk(sb.from('companies').update({ name: c.name, tax_number: c.tax, commercial_register: c.cr, currency: c.curr, financial_year_start_month: c.fym, email: c.email, address: c.addr }).eq('id', id));
export async function saveImport(sb, companyId, y, m, file, rows, bad) {
  await chk(sb.from('excel_imports').delete().eq('company_id', companyId).eq('period_year', y).eq('period_month', m));
  const im = await chk(sb.from('excel_imports').insert({ company_id: companyId, file_name: file, period_year: y, period_month: m, total_records: rows.length + bad, imported_records: rows.length, failed_records: bad }).select().single());
  try {
    for (let i = 0; i < rows.length; i += 500)
      await chk(sb.from('financial_records').insert(rows.slice(i, i + 500).map((r) => ({ company_id: companyId, import_id: im.id, period_year: y, period_month: m, account_code: r.account_code, account_name: r.account_name, debit: r.debit, credit: r.credit, balance: r.balance, notes: r.notes, transaction_date: r.transaction_date || null }))));
  } catch (e) { await sb.from('excel_imports').delete().eq('id', im.id); throw e; }
}
