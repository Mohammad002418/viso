// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import Ledger from '@/components/Ledger';
afterEach(cleanup);
describe('A03 XSS: React escapes imported data', () => {
  it('malicious Excel cell content is shown as text, never executed', () => {
    const evil = '<img src=x onerror=alert(1)><script>alert(2)</script>';
    const { container } = render(<Ledger lang="ar" rows={[{ account_code: evil, account_name: evil, debit: 1, credit: 0, balance: 1, transaction_date: '2026-01-01', notes: evil }]} />);
    expect(container.querySelector('img')).toBeNull(); expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
  it('shows empty state', () => { const { container } = render(<Ledger lang="en" rows={[]} />); expect(container.textContent).toContain('No matching'); });
});
