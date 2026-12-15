import { describe, it, expect } from 'vitest';
import { makeMock } from './mock-supabase';
import * as DB from '@/lib/db';
const row = (m) => ({ y: 2026, m, account_code: '1101', account_name: 'Cash', debit: 5, credit: 0, balance: 5, transaction_date: '2026-01-05', notes: '' });
describe('Supabase data layer (mock with RLS)', () => {
  it('full flow: signup, company, SDG, import, replace, logout/login, isolation', async () => {
    const sb = makeMock(), a = (await sb.auth.signUp({ email: 'a@x.co', password: 'Passw0rd1' })).data.user;
    let s = await DB.loadAll(sb, a.id); expect(sb.db.companies).toHaveLength(1);
    await DB.saveCompany(sb, s.companyId, { ...s.co, name: 'شركة النيل', curr: 'SDG' }); expect(sb.db.companies[0].currency).toBe('SDG');
    await DB.saveImport(sb, s.companyId, 2026, 1, 'January_2026.xlsx', [row(1), row(1)], 0); await DB.saveImport(sb, s.companyId, 2026, 2, 'f.xlsx', [row(2)], 1);
    expect(sb.db.financial_records).toHaveLength(3);
    await DB.saveImport(sb, s.companyId, 2026, 1, 'again.xlsx', [row(1)], 0);   // استبدال
    expect(sb.db.excel_imports).toHaveLength(2); expect(sb.db.financial_records).toHaveLength(2);
    await sb.auth.signOut(); await expect(DB.loadAll(sb, a.id)).rejects.toBeTruthy();   // بدون جلسة لا وصول
    await sb.auth.signInWithPassword({ email: 'a@x.co', password: 'Passw0rd1' }); s = await DB.loadAll(sb, a.id);
    expect(s.co.curr).toBe('SDG'); expect(s.rec).toHaveLength(2); expect(s.imp['2026-2'].bad).toBe(1);
    await sb.auth.signOut(); const b = (await sb.auth.signUp({ email: 'b@x.co', password: 'Passw0rd2' })).data.user, sb2 = await DB.loadAll(sb, b.id);
    expect(sb2.rec).toHaveLength(0); expect(sb2.co.name).toBe('');                                   // A01: عزل المستخدمين
    await expect(DB.saveImport(sb, s.companyId, 2026, 5, 'hack.xlsx', [row(5)], 0)).rejects.toBeTruthy(); // A01: لا كتابة في شركة غيره
    expect(sb.db.financial_records).toHaveLength(2);
  });
  it('wrong password and duplicate account are rejected', async () => {
    const sb = makeMock(); await sb.auth.signUp({ email: 'a@x.co', password: 'Passw0rd1' });
    expect((await sb.auth.signInWithPassword({ email: 'a@x.co', password: 'nope' })).error).toBeTruthy(); expect((await sb.auth.signUp({ email: 'a@x.co', password: 'Passw0rd1' })).error).toBeTruthy();
  });
});
