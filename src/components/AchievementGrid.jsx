export default function AchievementGrid({ achievements }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {achievements.map((a) => {
        const got = Boolean(a.unlockedAt);
        return (
          <li key={a.id} className={`flex items-center gap-3 rounded-xl border p-3 transition ${got ? 'border-neon-green/40 bg-neon-green/5 shadow-[0_0_18px_-8px_rgba(163,230,53,0.8)]' : 'border-line bg-panel opacity-60 grayscale'}`}>
            <span className="text-3xl" aria-hidden>{a.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white">{a.title}</p>
              <p className="text-xs text-white/55">{a.description}{a.accountOnly ? ' (accounts only)' : ''}</p>
              {got && <p className="text-[11px] text-neon-green/80">Unlocked {new Date(a.unlockedAt).toLocaleDateString()}</p>}
            </div>
            <span className="font-mono text-sm text-neon-purple">+{a.points}</span>
          </li>
        );
      })}
    </ul>
  );
}
