import { useEffect, useState } from 'react';
import { on } from '../services/arcade.js';

export default function AchievementToasts() {
  const [toasts, setToasts] = useState([]);

  useEffect(
    () =>
      on('achievements', (list) => {
        const stamped = list.map((a) => ({ ...a, key: `${a.id}-${Date.now()}-${Math.random()}` }));
        setToasts((t) => [...t, ...stamped]);
        for (const s of stamped) setTimeout(() => setToasts((t) => t.filter((x) => x.key !== s.key)), 5000);
      }),
    [],
  );

  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.slice(-3).map((a) => (
        <div
          key={a.key}
          className="flex items-center gap-3 rounded-xl border border-neon-green/50 bg-ink/95 px-4 py-3 shadow-[0_0_24px_-6px_rgba(163,230,53,0.7)] animate-[toast-in_.35s_ease-out]"
        >
          <span className="text-3xl" aria-hidden>{a.icon}</span>
          <div>
            <p className="text-xs uppercase tracking-widest text-neon-green">Achievement unlocked · +{a.points}</p>
            <p className="font-semibold text-white">{a.title}</p>
            <p className="text-xs text-white/55">{a.description}</p>
          </div>
        </div>
      ))}
      <style>{`@keyframes toast-in{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
