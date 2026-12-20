import { useEffect, useRef, useState } from 'react';
import * as arcade from '../services/arcade.js';

export default function AuthModal({ mode, onMode, onClose }) {
  const [form, setForm] = useState({ username: '', password: '', displayName: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const first = useRef(null);
  const online = arcade.getState().online;
  const isLogin = mode === 'login';

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await arcade.login(form);
      else await arcade.register(form);
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const input =
    'w-full rounded-lg bg-panel border border-line px-3 py-2 text-white placeholder:text-white/35 outline-none focus:border-neon-blue focus:ring-2 focus:ring-cyan-400/30 transition';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="w-full max-w-sm rounded-2xl border border-purple-500/40 bg-ink p-6 shadow-[0_0_40px_-10px_rgba(168,85,247,0.6)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="auth-title" className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-lime-400 bg-clip-text text-transparent">
          {isLogin ? 'Welcome back' : 'Create your player'}
        </h2>
        <p className="mt-1 text-sm text-white/55">
          {isLogin ? 'Log in to post scores and keep your stuff synced.' : 'Optional. Your guest favorites and bests come with you.'}
        </p>

        {!online ? (
          <p className="mt-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            Accounts aren't available right now. You can keep playing as a guest; your progress is saved in this browser.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <input ref={first} className={input} placeholder="Username" autoComplete="username" value={form.username} onChange={set('username')} required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" title="Letters, numbers and underscores" />
            {!isLogin && <input className={input} placeholder="Display name (optional)" value={form.displayName} onChange={set('displayName')} maxLength={30} />}
            <input className={input} type="password" placeholder="Password" autoComplete={isLogin ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} required minLength={isLogin ? 1 : 8} />
            {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
            <button disabled={busy} className="w-full rounded-lg bg-gradient-to-r from-cyan-500 to-purple-600 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60 transition">
              {busy ? 'Hang on…' : isLogin ? 'Log in' : 'Sign up'}
            </button>
          </form>
        )}

        <div className="mt-4 flex items-center justify-between text-sm">
          {online ? (
            <button type="button" className="text-neon-blue hover:text-neon-blue" onClick={() => { setError(''); onMode(isLogin ? 'register' : 'login'); }}>
              {isLogin ? 'New here? Sign up' : 'Have an account? Log in'}
            </button>
          ) : <span />}
          <button type="button" className="text-white/55 hover:text-white/85" onClick={onClose}>Keep playing as guest</button>
        </div>
      </div>
    </div>
  );
}
