'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { emailOk, passwordOk } from '@/lib/logic';
export default function Login() {
  const { t, lang, CLOUD, signIn, signUp } = useApp(), router = useRouter(), [up, setUp] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => {
    setMsg('');
    if (!emailOk(email.trim()) || (up ? !passwordOk(pass) : !pass)) return setMsg(t('authBad'));
    setBusy(true);
    try { const r = up ? await signUp(email.trim(), pass, name) : await signIn(email.trim(), pass).then(() => 'ok'); if (r === 'confirm') setMsg(t('confirmMail')); else router.replace(`/${lang}/dashboard`); }
    catch { setMsg(t('authErr')); } // رسالة عامة بدون كشف سبب الفشل (OWASP A07)
    setBusy(false);
  };
  return (
    <div className="min-h-dvh grid place-items-center p-4" style={{ background: 'var(--bg)' }}>
      <div className="box p-6 w-full max-w-sm space-y-3">
        <div className="flex items-center gap-2"><div className="w-10 h-10 rounded-xl bg-brand grid place-items-center font-extrabold text-white">V</div><div className="font-extrabold text-lg">VISO</div></div>
        {!CLOUD ? <><p className="text-sm text-mute">{t('local')}</p><Link className="btn pri block text-center" href={`/${lang}/dashboard`}>{t('nav_dash')}</Link></> : <>
          <div className="font-bold">{t(up ? 'signup' : 'login')}</div>
          {up && <label className="text-xs text-mute grid gap-1"><span>{t('aname')}</span><input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
          <label className="text-xs text-mute grid gap-1"><span>{t('email')}</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          <label className="text-xs text-mute grid gap-1"><span>{t('pass')}</span><input type="password" value={pass} maxLength={72} onChange={(e) => setPass(e.target.value)} autoComplete={up ? 'new-password' : 'current-password'} /></label>
          <div className="text-sm text-rose-600" role="alert">{msg}</div>
          <button className="btn pri w-full" disabled={busy} onClick={go}>{t(up ? 'signup' : 'login')}</button>
          <button className="btn sec w-full" onClick={() => { setUp(!up); setMsg(''); }}>{t(up ? 'haveAcc' : 'noAccQ')}</button></>}
      </div>
    </div>
  );
}
