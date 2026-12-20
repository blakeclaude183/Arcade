import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useArcade } from '../context/ArcadeContext.jsx';

/** Navbar slot: "Log in" button for guests, avatar dropdown for players. */
export default function UserMenu() {
  const { ready, online, user, openAuth, logout } = useArcade();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!ready) return <div className="h-9 w-20 animate-pulse rounded-lg bg-panel2" />;
  if (!user)
    return (
      <button
        onClick={() => openAuth('login')}
        title={online ? 'Log in or sign up' : 'Accounts are offline; playing as guest'}
        className="rounded-lg border border-neon-blue/60 px-3 py-1.5 text-sm font-medium text-neon-blue hover:bg-cyan-400/10 hover:shadow-[0_0_16px_-4px_rgba(34,211,238,0.8)] transition"
      >
        Log in
      </button>
    );

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-panel2 transition">
        <span className="text-xl">{user.avatar}</span>
        <span className="hidden sm:inline text-sm font-medium text-white/85">{user.displayName}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-ink shadow-xl">
          <Link to={`/u/${user.username}`} onClick={() => setOpen(false)} className="block px-4 py-2 text-sm text-white/85 hover:bg-panel2">My profile</Link>
          <Link to="/achievements" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm text-white/85 hover:bg-panel2">Achievements</Link>
          <button onClick={() => { setOpen(false); logout(); }} className="block w-full px-4 py-2 text-left text-sm text-rose-300 hover:bg-panel2">Log out</button>
        </div>
      )}
    </div>
  );
}
