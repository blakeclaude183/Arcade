import { NavLink } from 'react-router-dom'
import { CATEGORIES } from '../games/categories.js'
import { gamesInCategory } from '../games/registry.js'

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <div onClick={onClose} className={`fixed inset-0 z-40 bg-black/60 transition lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <aside className={`fixed bottom-0 left-0 top-0 z-50 w-64 overflow-y-auto border-r border-line bg-panel p-3 transition-transform scrollbar-thin lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:bg-transparent ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-2 flex items-center justify-between px-2 lg:hidden">
          <span className="font-display font-bold">Categories</span>
          <button onClick={onClose} className="text-2xl text-white/60" aria-label="Close">×</button>
        </div>
        <p className="mb-2 hidden px-3 pt-2 text-[11px] font-bold uppercase tracking-[.2em] text-white/35 lg:block">Categories</p>
        <nav className="flex flex-col gap-0.5">
          {CATEGORIES.map((c) => (
            <NavLink key={c.id} to={`/category/${c.id}`} onClick={onClose}
              className={({ isActive }) => `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
              <span className="grid h-7 w-7 place-items-center rounded-md text-base" style={{ background: c.color + '22' }}>{c.icon}</span>
              <span className="flex-1">{c.name}</span>
              <span className="text-xs text-white/30 group-hover:text-white/60">{gamesInCategory(c.id).length}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 rounded-xl border border-line bg-gradient-to-br from-neon-purple/15 to-neon-blue/10 p-4 text-xs text-white/60">
          <p className="mb-1 font-bold text-white">100% free, zero downloads</p>
          Every game here is original and runs right in your browser.
        </div>
      </aside>
    </>
  )
}
