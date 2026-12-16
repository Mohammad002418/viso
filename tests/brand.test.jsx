// @vitest-environment jsdom
// الشعار يظهر في صفحة الدخول بنص بديل مترجم (إمكانية الوصول)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/en/login' }));
vi.mock('@/lib/supabase', () => ({ supabase: null, CLOUD: false }));
import AppProvider from '@/components/AppProvider';
import Login from '@/components/Login';
afterEach(cleanup);
describe('VISO logo', () => {
  it('shows the logo with a translated alt text on the login page', () => {
    render(<AppProvider lang="en"><Login /></AppProvider>);
    const logo = screen.getByAltText('VISO – Visualize Your Data');
    expect(logo.getAttribute('src')).toBe('/brand/viso-logo.jpg');
  });
});
