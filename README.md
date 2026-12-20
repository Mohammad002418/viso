# VISO – أظهر بياناتك (النسخة 2: Next.js + Supabase)

لوحة مالية ثنائية اللغة (عربي RTL / English LTR): ارفع ملفات Excel/CSV شهرية، اربط الأعمدة، وشاهد المدين والدائن والرصيد في جداول ورسوم. العملات: SAR و**SDG (جنيه سوداني)** وAED وEGP وKWD وUSD.

## التقنيات
Next.js 16 (App Router) · React 19 · Tailwind CSS 3 · Chart.js · Supabase (Auth + Postgres + RLS) · read-excel-file + papaparse · Vitest + Testing Library

## هيكل المشروع
| المسار | الوظيفة |
|---|---|
| `app/[lang]/…` | الصفحات: `/ar|en/dashboard` و`upload` و`profile` و`login` |
| `components/` | الواجهة (Shell, Dashboard, Upload, Profile, Login, Charts, Ledger) |
| `lib/logic.js` | قراءة الأرقام والتواريخ، كشف الأعمدة، التحقق، منع حقن CSV |
| `lib/db.js` | التعامل مع Supabase (الشركة، الاستيراد، الاستبدال) |
| `supabase/schema.sql` | الجداول وسياسات RLS |
| `public/samples/` | ثلاثة ملفات Excel تجريبية |
| `tests/` | اختبارات المنطق وSupabase وXSS وتدفق الواجهة وOWASP |
| `legacy/index.html` | النسخة الأولى (ملف واحد) للرجوع إليها |

## التشغيل محليًا
```bash
npm install
cp .env.example .env.local        # ثم ضع قيم Supabase (اختياري)
npm run dev                       # http://localhost:3000  (يحوّل إلى /ar)
```
بدون قيم Supabase يعمل **وضعًا تجريبيًا** (بيانات في المتصفح بلا حسابات). مع القيم تظهر شاشة تسجيل الدخول.

## الاختبارات
```bash
npm test             # 20 اختبارًا: منطق، Supabase وهمي، XSS، تدفق الواجهة
npm run build && npm run test:owasp   # 24 فحصًا أمنيًا على OWASP Top 10 (يشغّل الخادم محليًا)
npm run test:all     # الكل
```
اختبارات Supabase تستخدم عميلًا وهميًا يحاكي الخدمة وRLS، ولا تتصل بمشروعك الحقيقي.

## ربط Supabase
1. أنشئ مشروعًا في https://supabase.com ثم **SQL Editor** وشغّل `supabase/schema.sql`.
2. **Authentication → Providers → Email**: أثناء التجربة عطّل «Confirm email». ومن **Authentication → Policies/Settings** اجعل الحد الأدنى لكلمة المرور 8 أو أكثر.
3. **Project Settings → API**: انسخ Project URL وanon public key إلى `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Authentication → URL Configuration**: أضف `http://localhost:3000` ورابط Netlify لاحقًا (مثال: `https://viso-manager.netlify.app`). اجعل **Site URL** هو رابط موقعك الحقيقي، وإلا ستفتح رسالة تأكيد البريد صفحة غير موجودة. **لا تستخدم مفتاح service_role أبدًا.**

## الرفع على GitHub
```bash
git init && git add . && git commit -m "VISO Next.js"
git branch -M main
git remote add origin https://github.com/USERNAME/viso.git
git push -u origin main
```
(ملف `.env.local` مستثنى تلقائيًا ولن يُرفع.)

## النشر على Netlify
1. https://app.netlify.com → **Add new site → Import an existing project → GitHub** واختر المستودع.
2. الإعدادات تُقرأ من `netlify.toml` (الأمر `npm run build`)، ويتعرّف Netlify على Next.js تلقائيًا.
3. **Site configuration → Environment variables**: أضف `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_ANON_KEY`. ثم **Deploy**.
4. أضف رابط الموقع في Supabase (URL Configuration) كما في الخطوة 4 أعلاه.
5. افحص ترويسات الأمان بعد النشر عبر https://securityheaders.com.

## قيود معروفة
- CSP تسمح بـ `unsafe-inline` للسكربت (يتطلب Next.js وضع nonce ومعالجة ديناميكية للتشديد).
- صيغة XLS القديمة غير مدعومة عمدًا (نسخة SheetJS على npm بها ثغرات معروفة). المدعوم: XLSX وCSV.
- حماية الصفحات في المتصفح فقط؛ الحماية الحقيقية للبيانات هي RLS في Supabase.
- الاستيراد ليس ذريًا بالكامل (يحذف الاستيراد الناقص عند الفشل)؛ الأفضل لاحقًا دالة RPC بمعاملة واحدة.
- الشعار غير مدعوم في هذه النسخة، والتصدير CSV وطباعة فقط (لا Excel/PDF حقيقيان).
- لم يُختبر المشروع مع Supabase حقيقي ولا على Netlify فعليًا.
