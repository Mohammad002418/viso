// اختبارات أمنية على مقياس OWASP Top 10 (2021). تشغيل: npm run build ثم npm run test:owasp
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
const results = []; const rec = (id, name, ok, note = '') => { results.push({ id, name, ok, note }); console.log(`${ok === true ? 'PASS' : ok === 'warn' ? 'WARN' : ok === 'skip' ? 'SKIP' : 'FAIL'} ${id} ${name}${note ? ' — ' + note : ''}`); };
const walk = (d, out = []) => { for (const e of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, out) : out.push(p); } return out; };
const src = ['app', 'components', 'lib'].flatMap((d) => walk(d)).filter((f) => /\.(js|jsx)$/.test(f)); const read = (f) => fs.readFileSync(f, 'utf8'); const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const grep = (re, files = src) => files.filter((f) => re.test(code(f)));

// A01 Broken Access Control
const sql = read('supabase/schema.sql'), tables = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
rec('A01', 'كل الجداول مفعّل عليها RLS ولها سياسات', tables.length === 3 && tables.every((t) => new RegExp(`alter table public\\.${t} enable row level security`).test(sql) && new RegExp(`on public\\.${t} for all`).test(sql)), tables.join(','));
rec('A01', 'السياسات تعتمد auth.uid() ولا توجد سياسة مفتوحة (using true)', (sql.match(/auth\.uid\(\)/g) || []).length >= 6 && !/using\s*\(\s*true\s*\)/i.test(sql));
rec('A01', 'حارس المسارات يوجّه غير المسجل إلى صفحة الدخول', /router\.replace\(`\/\$\{lang\}\/login`\)/.test(read('components/Shell.jsx')));
rec('A01', 'لا يُرسل company_id أو user_id من المستخدم (يُشتق من الجلسة/RLS)', !grep(/user_id:\s*(?!uid)\w*\.?(co|form|f)\b/).length);

// A02 Cryptographic Failures / secrets
const built = walk('.next').filter((f) => /\.(js|html|json|txt)$/.test(f) && !/cache|trace|diagnostics/.test(f)); const leak = built.filter((f) => /sb_secret_[A-Za-z0-9_-]{20,}|SUPABASE_SERVICE_ROLE/i.test(read(f)));
const jwtRole = built.filter((f) => [...read(f).matchAll(/eyJ[\w-]{10,}\.([\w-]{20,})\.[\w-]{10,}/g)].some((m) => { try { return JSON.parse(Buffer.from(m[1], 'base64url').toString()).role === 'service_role'; } catch { return false; } }));
rec('A02', 'لا مفتاح service_role ولا أسرار داخل الملفات المبنية', !leak.length && !jwtRole.length);
rec('A02', 'ملفات .env مستثناة من Git', /^\.env$/m.test(read('.gitignore')) && !fs.existsSync('.env'));

// A03 Injection
rec('A03', 'لا dangerouslySetInnerHTML ولا innerHTML ولا eval ولا new Function ولا document.write', !grep(/dangerouslySetInnerHTML|\.innerHTML|\beval\(|new Function\(|document\.write/).length);
rec('A03', 'لا SQL خام (الاستعلامات عبر عميل Supabase المُعامَل)', !grep(/\.rpc\(|SELECT\s.+FROM|INSERT\s+INTO|`\s*(select|insert|update|delete)\s/i).length);

// A04 Insecure Design
const lg = read('lib/logic.js'); rec('A04', 'حدود الحجم (10MB) وعدد الصفوف (50,000) وطول النص مفعّلة', /maxBytes:10\*1024\*1024/.test(lg) && /maxRows:50000/.test(lg) && /maxText:200/.test(lg));
rec('A04', 'صيغة XLS القديمة غير مدعومة (تقليل سطح الهجوم)', /\(xlsx\|csv\)/.test(lg));

// A05 Security Misconfiguration — خادم حقيقي
const PORT = 3111, srv = spawn('npx', ['next', 'start', '-p', String(PORT)], { stdio: 'ignore' }); const base = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 60; i++) { try { await fetch(base + '/ar/login'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
try {
  const r = await fetch(base + '/ar/login'), h = r.headers, html = await r.text(), csp = h.get('content-security-policy') || '';
  rec('A05', 'ترويسات الأمان كلها موجودة', ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy', 'cross-origin-opener-policy'].every((k) => h.get(k)));
  rec('A05', 'X-Powered-By مخفي', !h.get('x-powered-by'));
  rec('A05', 'CSP تمنع التضمين والمصادر الخارجية', /frame-ancestors 'none'/.test(csp) && /object-src 'none'/.test(csp) && /default-src 'self'/.test(csp) && /connect-src 'self' https:\/\/\*\.supabase\.co/.test(csp));
  rec('A05', "CSP تسمح بـ 'unsafe-inline' للسكربت (قيد معروف؛ الحل: nonce)", 'warn', 'يلزم middleware ونمط dynamic rendering');
  rec('A05', 'العربية RTL والإنجليزية LTR من الخادم', /lang="ar" dir="rtl"/.test(html) && /dir="ltr"/.test(await (await fetch(base + '/en/login')).text()));
  const probes = ['/.env', '/.git/config', '/package.json', '/supabase/schema.sql', '/lib/db.js', '/ar/nothing'].map(async (p) => [p, (await fetch(base + p)).status]);
  const st = await Promise.all(probes); rec('A05', 'الملفات الحساسة ومسارات غير موجودة تعيد 404', st.every(([, s]) => s === 404), st.map((x) => x.join(':')).join(' '));
  const nf = await (await fetch(base + '/ar/nothing')).text(); rec('A05', 'صفحة 404 لا تكشف stack trace', !/at\s+\w+\s+\(|node_modules|\/home\//.test(nf));
  // A08
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]); rec('A08', 'كل السكربتات من نفس النطاق (لا CDN خارجي)', scripts.length > 0 && scripts.every((s) => s.startsWith('/_next/')), `${scripts.length} script`);
} finally { srv.kill(); }

// A06 Vulnerable and Outdated Components
const au = spawnSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8' });
try { const v = JSON.parse(au.stdout).metadata.vulnerabilities; rec('A06', 'npm audit (حزم الإنتاج): لا ثغرات high/critical', v.high + v.critical === 0, JSON.stringify(v)); } catch { rec('A06', 'npm audit', 'skip', 'تعذّر الاتصال بسجل npm'); }
// A07 Identification and Authentication Failures
rec('A07', 'رسائل فشل الدخول عامة ولا تعرض سبب الخطأ', !/catch\s*\(\w+\)\s*\{[^}]*(\.message)/.test(read('components/Login.jsx')) && /t\('authErr'\)/.test(read('components/Login.jsx')));
rec('A07', 'سياسة كلمة المرور (8+ حروف وأرقام) مطبقة عند التسجيل', /passwordOk\(pass\)/.test(read('components/Login.jsx')));
// A08 Software and Data Integrity
const pk = JSON.parse(read('package.json')); rec('A08', 'ملف package-lock.json موجود والإصدارات غير "latest"', fs.existsSync('package-lock.json') && ![...Object.values(pk.dependencies), ...Object.values(pk.devDependencies)].some((v) => /latest|^\*$/.test(v)));
// A09 Logging and Monitoring
rec('A09', 'لا تسجيل لكلمات المرور أو الرموز', !grep(/console\.(log|info|debug)\([^)]*(pass|token|session|password)/i).length, 'المراقبة والتنبيهات تتم في لوحة Supabase (Auth Logs)');
// A10 SSRF
rec('A10', 'لا مسارات API في الخادم ولا طلبات خارجية بروابط من المستخدم', !fs.existsSync('app/api') && src.flatMap((f) => [...read(f).matchAll(/fetch\(([^)]*)\)/g)].map((m) => m[1])).every((a) => /^[`'"]\/(?!\/)/.test(a.trim())));

const bad = results.filter((r) => r.ok === false); console.log(`\n${results.length} checks, ${bad.length} failed, ${results.filter((r) => r.ok === 'warn').length} warnings, ${results.filter((r) => r.ok === 'skip').length} skipped`); process.exit(bad.length ? 1 : 0);
