// @vitest-environment jsdom
// تدفق واجهة كامل: إنشاء حساب -> حفظ الشركة بعملة SDG -> رفع ملف CSV -> التأكد من حفظه (Supabase وهمي)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { makeMock } from './mock-supabase';
const h = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: h.replace }), usePathname: () => '/ar/dashboard' }));
vi.mock('@/lib/supabase', async () => { const { makeMock } = await import('./mock-supabase'); return { supabase: makeMock(), CLOUD: true }; });
import { supabase } from '@/lib/supabase';
import AppProvider from '@/components/AppProvider';
import Login from '@/components/Login';
import Profile from '@/components/Profile';
import Upload from '@/components/Upload';
afterEach(cleanup);
const typeInto = (label, v) => fireEvent.change(screen.getAllByLabelText(label)[0], { target: { value: v } });
describe('UI flow (Arabic, mock Supabase)', () => {
  it('signup -> SDG company -> CSV upload -> data saved', async () => {
    render(<AppProvider lang="ar"><Login /><Profile /><Upload /></AppProvider>);
    // 1) زر التبديل يعرض النص الصحيح (اختبار انحدار لخطأ المفتاح المكرر)
    const toggle = await screen.findByText('ليس لديك حساب؟ أنشئ حسابًا'); fireEvent.click(toggle);
    // 2) كلمة مرور ضعيفة مرفوضة
    typeInto('البريد', 'ahmed@example.com'); typeInto('كلمة المرور', '12345678'); fireEvent.click(screen.getAllByText('إنشاء حساب').at(-1));
    expect(await screen.findByText(/8 أحرف/)).toBeTruthy(); expect(supabase.users).toHaveLength(0);
    // 3) إنشاء الحساب
    typeInto('كلمة المرور', 'Passw0rd1'); fireEvent.click(screen.getAllByText('إنشاء حساب').at(-1));
    await waitFor(() => expect(supabase.users).toHaveLength(1)); await waitFor(() => expect(h.replace).toHaveBeenCalledWith('/ar/dashboard'));
    await waitFor(() => expect(supabase.db.companies).toHaveLength(1));
    // 4) الشركة بعملة الجنيه السوداني
    typeInto('اسم الشركة', 'شركة النيل للتجارة'); fireEvent.change(screen.getByDisplayValue(/SAR/), { target: { value: 'SDG' } }); fireEvent.click(screen.getByText('حفظ التغييرات'));
    await waitFor(() => expect(supabase.db.companies[0].currency).toBe('SDG')); expect(supabase.db.companies[0].name).toBe('شركة النيل للتجارة');
    // 5) رفع ملف CSV
    const csv = 'رقم الحساب,اسم الحساب,مدين,دائن\n1101,النقدية,"1,500.50",0\n4101,المبيعات,0,2000\n5101,<b>تكلفة</b>,abc,0\n';
    const file = new File([csv], 'January_2026.csv', { type: 'text/csv' }); Object.defineProperty(file, 'text', { value: async () => csv });
    fireEvent.change(document.querySelector('input[type=file]'), { target: { files: [file] } });
    fireEvent.click(await screen.findByText('استيراد الملفات'));
    await waitFor(() => expect(supabase.db.financial_records).toHaveLength(2));
    expect(supabase.db.financial_records[0].debit).toBe(1500.5); expect(supabase.db.excel_imports[0].failed_records).toBe(1);
    expect(await screen.findByText('تنزيل تقرير الأخطاء')).toBeTruthy();   // الصف الخاطئ لم يُتجاهل بصمت
  });
});
