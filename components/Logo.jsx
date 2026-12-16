import { useId } from 'react';
/** شعار VISO مبني بالكود: علامة SVG بتدرج لوني + نص حقيقي، فيتجاوب مع حجم الشاشة ويتبع الوضع الداكن */
export default function Logo({ variant = 'full', tagline = 'Visualize Your Data', className = '' }) {
  const id = useId(), gl = `${id}-l`, gr = `${id}-r`;
  const mark = (
    <svg viewBox="0 0 120 106" className="h-full w-auto shrink-0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gl} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#4C1D95" /></linearGradient>
        <linearGradient id={gr} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2DD4BF" /><stop offset="1" stopColor="#2563EB" /></linearGradient>
      </defs>
      <path fill={`url(#${gl})`} d="M2 16C22 14 42 26 52 50C58 66 62 82 68 100C50 104 38 98 32 84C24 66 12 38 2 16Z" />
      <path fill={`url(#${gr})`} d="M118 0C102 16 90 38 72 60C66 67 60 72 46 76C60 64 72 46 82 28C92 12 104 2 118 0Z" />
    </svg>
  );
  if (variant === 'mark') return <span role="img" aria-label="VISO" className={`inline-flex ${className}`}>{mark}</span>;
  return (
    <span role="img" aria-label={`VISO – ${tagline}`} className={`flex items-center gap-3 ${className}`}>
      <span className="flex h-14 sm:h-16">{mark}</span>
      <span className="flex flex-col leading-none">
        <span className="font-extrabold tracking-tight text-3xl sm:text-4xl" style={{ color: 'var(--ink)' }}>VISO</span>
        <span className="mt-1.5 whitespace-nowrap text-[10px] sm:text-xs font-semibold uppercase tracking-[.18em] text-mute">{tagline}</span>
      </span>
    </span>
  );
}
