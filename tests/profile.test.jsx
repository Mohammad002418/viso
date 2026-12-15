// @vitest-environment jsdom
// اختبار انحدار: الكتابة في حقول ملف الشركة يجب ألا تُفقد الحرف التالي ولا تفرض حدًا صغيرًا
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
vi.mock('@/lib/supabase', () => ({ supabase: null, CLOUD: false }));
import AppProvider from '@/components/AppProvider';
import Profile from '@/components/Profile';
afterEach(cleanup);
describe('Company profile inputs keep focus and accept long text', () => {
  it('keeps the same input element across keystrokes and accepts 20+ characters', () => {
    render(<AppProvider lang="en"><Profile /></AppProvider>);
    const name = screen.getByLabelText('Company name');
    fireEvent.change(name, { target: { value: 'a' } });
    expect(screen.getByLabelText('Company name')).toBe(name);           // لم تُعَد إنشاؤها (فقدان التركيز)
    fireEvent.change(name, { target: { value: 'abcdefghijklmnopqrstuvwxyz' } });
    expect(screen.getByLabelText('Company name').value).toBe('abcdefghijklmnopqrstuvwxyz');
    const tax = screen.getByLabelText('Tax number');
    fireEvent.change(tax, { target: { value: '123456789012345678901' } });
    expect(screen.getByLabelText('Tax number').value).toBe('123456789012345678901');
    const cr = screen.getByLabelText('Commercial register');
    fireEvent.change(cr, { target: { value: '9' } });
    expect(screen.getByLabelText('Commercial register')).toBe(cr);
    expect(cr.value).toBe('9');
  });
});
