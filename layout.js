import '../globals.css';
import AppProvider from '@/components/AppProvider';
import { T } from '@/lib/i18n';
export const dynamicParams = false;
export const generateStaticParams = () => [{ lang: 'ar' }, { lang: 'en' }];
export async function generateMetadata({ params }) { const { lang } = await params; return { title: `VISO – ${T[lang].tag}` }; }
export default async function RootLayout({ children, params }) {
  const { lang } = await params;
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-theme="light">
      <head><link rel="preconnect" href="https://fonts.googleapis.com" /><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" /></head>
      <body><AppProvider lang={lang}>{children}</AppProvider></body>
    </html>
  );
}
