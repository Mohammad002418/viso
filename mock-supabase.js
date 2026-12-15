// عميل Supabase وهمي يحاكي Auth وجداول مع سياسات RLS (لا يتصل بالإنترنت)
export function makeMock() {
  const db = { companies: [], excel_imports: [], financial_records: [] }, users = []; let cur = null, seq = 1; const uid = () => cur?.id;
  const own = (t, r) => (t === 'companies' ? r.user_id === uid() : db.companies.some((c) => c.id === r.company_id && c.user_id === uid()));
  const from = (t) => {
    const st = { op: 'select', f: [], range: null, payload: null, single: null, want: false };
    const q = { select() { if (st.op !== 'select') st.want = true; return q; }, order() { return q; }, insert(p) { st.op = 'insert'; st.payload = p; return q; }, update(p) { st.op = 'update'; st.payload = p; return q; }, delete() { st.op = 'delete'; return q; },
      eq(k, v) { st.f.push([k, v]); return q; }, range(a, b) { st.range = [a, b]; return q; }, maybeSingle() { st.single = 'm'; return q; }, single() { st.single = 'o'; return q; }, then(a, b) { return Promise.resolve(run()).then(a, b); } };
    function run() {
      if (!uid()) return { data: null, error: { message: 'not authenticated' } };
      const rows = db[t], m = (r) => own(t, r) && st.f.every(([k, v]) => r[k] === v);
      if (st.op === 'insert') {
        const arr = [].concat(st.payload).map((p) => ({ id: 'id' + seq++, ...p }));
        if (arr.some((r) => !own(t, r))) return { data: null, error: { message: 'RLS violation' } };
        if (t === 'excel_imports' && arr.some((a) => rows.some((r) => r.company_id === a.company_id && r.period_year === a.period_year && r.period_month === a.period_month))) return { data: null, error: { message: 'duplicate key' } };
        rows.push(...arr); return { data: st.want ? (st.single ? arr[0] : arr) : null, error: null };
      }
      if (st.op === 'update') { rows.filter(m).forEach((r) => Object.assign(r, st.payload)); return { data: null, error: null }; }
      if (st.op === 'delete') { const d = rows.filter(m); db[t] = rows.filter((r) => !d.includes(r)); if (t === 'excel_imports') db.financial_records = db.financial_records.filter((r) => !d.some((x) => x.id === r.import_id)); return { data: null, error: null }; }
      let o = rows.filter(m); if (st.range) o = o.slice(st.range[0], st.range[1] + 1); return { data: st.single ? o[0] || null : o, error: null };
    }
    return q;
  };
  const auth = {
    async signUp({ email, password }) { if (users.find((u) => u.email === email)) return { data: {}, error: { message: 'User already registered' } }; const u = { id: 'u' + seq++, email, password }; users.push(u); cur = u; return { data: { user: u, session: { user: u } }, error: null }; },
    async signInWithPassword({ email, password }) { const u = users.find((x) => x.email === email && x.password === password); if (!u) return { data: {}, error: { message: 'Invalid login credentials' } }; cur = u; return { data: { user: u, session: { user: u } }, error: null }; },
    async signOut() { cur = null; return { error: null }; },
    async getSession() { return { data: { session: cur ? { user: cur } : null } }; },
    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
  };
  return { from, auth, db, users };
}
