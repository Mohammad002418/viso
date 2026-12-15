'use client';
import { Chart as C, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
C.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);
const sum = (a, f) => a.reduce((s, r) => s + f(r), 0);
export default function Charts({ rec, rows, year, years, t, months }) {
  const css = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null, B6 = css?.getPropertyValue('--b6').trim() || '#2563EB';
  C.defaults.color = css?.getPropertyValue('--mute').trim() || '#64748B';
  const lab = months.map((m) => m.slice(0, 3)), by = (y, f) => months.map((_, i) => sum(rec.filter((r) => r.y === y && r.m === i + 1), f));
  const pal = [B6, '#F59E0B', '#059669', '#DC2626'], acc = {};
  rows.forEach((r) => { acc[r.account_name] = (acc[r.account_name] || 0) + r.balance; });
  const top = Object.entries(acc).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 7);
  const opt = { responsive: true, maintainAspectRatio: false };
  return (
    <>
      <div className="grid lg:grid-cols-2 gap-3">
        <div className="box p-4"><div className="font-semibold text-sm mb-2">{t('c1')}</div><div className="h-56 sm:h-64 lg:h-72"><Bar options={opt} data={{ labels: lab, datasets: [{ label: t('debit'), data: by(year, (r) => r.debit), backgroundColor: '#059669', borderRadius: 4 }, { label: t('credit'), data: by(year, (r) => r.credit), backgroundColor: B6, borderRadius: 4 }] }} /></div></div>
        <div className="box p-4"><div className="font-semibold text-sm mb-2">{t('c2')}</div><div className="h-56 sm:h-64 lg:h-72"><Line options={opt} data={{ labels: lab, datasets: years.map((y, i) => ({ label: String(y), data: by(y, (r) => r.debit - r.credit), borderColor: pal[i % 4], backgroundColor: pal[i % 4], tension: 0.3 })) }} /></div></div>
      </div>
      <div className="box p-4"><div className="font-semibold text-sm mb-2">{t('c3')}</div><div className="h-56 sm:h-64 lg:h-72"><Bar options={{ ...opt, indexAxis: 'y', plugins: { legend: { display: false } } }} data={{ labels: top.map((x) => x[0]), datasets: [{ label: t('balance'), data: top.map((x) => x[1]), backgroundColor: top.map((x) => (x[1] >= 0 ? B6 : '#DC2626')), borderRadius: 4 }] }} /></div></div>
    </>
  );
}
