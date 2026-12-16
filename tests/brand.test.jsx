// @vitest-environment jsdom
// الشعار المبني بالكود يظهر في صفحة الدخول بنص مترجم وبنص مرئي (إمكانية الوصول)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/en/login' }));
vi.mock('@/lib/supabase', () => ({ supabase: null, CLOUD: false }));
import AppProvider from '@/components/AppProvider';
import Login from '@/components/Login';
import Logo from '@/components/Logo';
afterEach(cleanup);
describe('VISO logo', () => {
  it('renders the code-based logo with translated label and visible text on login', () => {
    render(<AppProvider lang="en"><Login /></AppProvider>);
    expect(screen.getByRole('img', { name: 'VISO – Visualize Your Data' })).toBeTruthy();
    expect(screen.getByText('VISO')).toBeTruthy();
    expect(screen.getByText('Visualize Your Data')).toBeTruthy();
  });
  it('mark variant is labelled for screen readers', () => {
    render(<Logo variant="mark" />);
    expect(screen.getByRole('img', { name: 'VISO' })).toBeTruthy();
  });
});
